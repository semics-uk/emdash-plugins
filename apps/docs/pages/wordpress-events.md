# Move from The Events Calendar

This guide moves an events site from WordPress and The Events Calendar to EmDash, keeping each event's date,
time zone and venue. It uses the EmDash Exporter plugin and one short script.

The script is needed because a plain import loses the dates:

- **The dates are skipped.** The Events Calendar stores them in custom fields such as `_EventStartDate`. EmDash's
  importer ignores custom fields whose names start with an underscore, so events arrive without a date. An event
  without a start can't be booked.
- **Past events can go missing.** The Events Calendar hides finished events from normal WordPress queries, and the
  exporter uses one of those.

## What moves and what doesn't

| In WordPress | In EmDash |
| --- | --- |
| Event title, text, excerpt and featured image | Moved by EmDash's importer |
| Start, end and time zone | Moved by the script below |
| Venue | The name only, as text |
| Recurring events (Events Calendar Pro) | Not moved. Set the repeat again in the event's panel ([Recurring events](events.md#recurring-events)) |
| Tickets, RSVPs and attendees | Not moved. Export the attendee list as a CSV from WordPress and keep it |
| Organisers, event categories, cost and event website | Not covered by the script |

## Is semics Events enough for you?

The Free edition takes free bookings and RSVPs, with capacity, a waitlist, recurring events, confirmation emails,
an attendee CSV and check-in by name or code. Selling tickets, custom attendee questions and QR check-in need
[Events Pro](editions.md), which is paid. Emails and the admin are in English.

If you only list events and never take bookings, you may not need a booking plugin at all. An events collection
with dates will do.

## Before you start

- Work on a **staging copy** of the WordPress site. The script changes the events' post type, so events
  disappear from that site's calendar.
- The copy needs a public address, because EmDash refuses to import from private ones.
- You need [WP-CLI](https://wp-cli.org) on the copy.
- Leave the old site running until you have checked the result.

## 1. Create the events collection in EmDash

Follow [Install, step 4](install.md#4-events-add-an-events-collection), with one change: name the text field
`content` instead of `body`. EmDash's importer writes event text to a field called `content`.

Create this before importing, so that the importer finds `starts_at`, `ends_at`, `timezone` and `venue`.

## 2. Keep the events visible to the exporter

On the staging copy, save this as `wp-content/mu-plugins/emdash-events.php`:

```php
<?php
add_action('init', static function () {
	register_post_type('event', [
		'label'    => 'Events',
		'public'   => true,
		'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'custom-fields'],
	]);
});
```

EmDash matches a post type called `event` to a collection called `events`.

## 3. Copy the dates into plain fields

Save this as `prepare-events.php` on the staging copy:

```php
<?php
/**
 * Copies event dates, time zone and venue from The Events Calendar into plain
 * custom fields that EmDash can import. Run with: wp eval-file prepare-events.php
 */
global $wpdb;
// Read the IDs directly: The Events Calendar hides past events from normal queries.
$ids = $wpdb->get_col("SELECT ID FROM $wpdb->posts WHERE post_type = 'tribe_events' AND post_status NOT IN ('trash', 'auto-draft')");
$done = 0;
foreach ($ids as $id) {
	$start = get_post_meta($id, '_EventStartDate', true);
	$end   = get_post_meta($id, '_EventEndDate', true);
	$zone  = get_post_meta($id, '_EventTimezone', true) ?: wp_timezone_string();
	if (!$start || !in_array($zone, timezone_identifiers_list(), true)) {
		echo "Check by hand: $id " . get_the_title($id) . " (start '$start', time zone '$zone')\n";
		continue;
	}
	$utc = static fn($local) => (new DateTimeImmutable($local, new DateTimeZone($zone)))
		->setTimezone(new DateTimeZone('UTC'))
		->format(DATE_ATOM);
	update_post_meta($id, 'starts_at', $utc($start));
	if ($end) {
		update_post_meta($id, 'ends_at', $utc($end));
	}
	update_post_meta($id, 'timezone', $zone);
	$venue = (int) get_post_meta($id, '_EventVenueID', true);
	if ($venue) {
		update_post_meta($id, 'venue', html_entity_decode(get_the_title($venue), ENT_QUOTES));
	}
	// The Events Calendar hides past events from the exporter. A plain post type avoids that.
	$wpdb->update($wpdb->posts, ['post_type' => 'event'], ['ID' => $id]);
	clean_post_cache($id);
	$done++;
}
echo "Prepared $done of " . count($ids) . " events\n";
```

Run it from the WordPress folder:

```sh
wp eval-file prepare-events.php
```

It prints how many events are ready. Times are converted to UTC, and the event's own time zone is kept next to
them, so an evening event in summer still shows at the right local time.

An event listed under "Check by hand" has no start, or has a fixed offset such as `UTC+1` in place of a named
time zone. Edit it in The Events Calendar, choose a city such as Europe/London, and run the script again. Events that are
already done are not touched.

## 4. Import into EmDash

1. Install the [EmDash Exporter](https://github.com/emdash-cms/wp-emdash) plugin on the staging copy.
2. In EmDash, open `/_emdash/admin/import/wordpress` and connect to the copy. EmDash's
   [import guide](https://docs.emdashcms.com/migration/content-import/) covers the connection.
3. On the review step, check that **Events** goes to the `events` collection, then import.

Don't use a WordPress export file (WXR) for this. EmDash's guide says that route doesn't copy every custom field.

## 5. Check, then open bookings

1. Compare a few events with the old site: one in summer, one in winter and one that has passed.
2. Open an event, then the **Tickets & booking** panel, and choose **Enable booking**. Do this for each event that
   takes bookings ([Events guide](events.md#make-an-event-bookable)).
3. If an upcoming event already has bookings in WordPress, lower its capacity by that number so you don't
   oversell. Those people stay on your exported list.
4. Redirect the old event addresses. The Events Calendar uses `/event/name/` by default, and the collection above uses
   `/events/name`.

## What was tested

The script and the exporter were run on 2 January 2027 with WordPress 7.2, The Events Calendar 6.18 (free) and
EmDash Exporter 1.2.0. The test had an upcoming summer event, a winter event, a past event and one with a fixed
offset. The exported data was then passed through EmDash's own field-mapping code. The import screen itself was not part of the test, and neither
was Events Calendar Pro, so check a few events before you switch over.
