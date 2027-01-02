// Astro entry of the suite. `<BookingWithWaiver event={entryId} />` goes on any page of the site; its
// signing step runs on `/_events/waiver`, which `eventsSuite()` injects.
// T168: `<BuyVoucher />` (with `eventsSuite({ vouchers })`) sells gift vouchers through `/_vouchers/buy`.
// T189: `<MembershipForm />` (with `eventsSuite({ memberships })`) takes memberships through `/_memberships/apply`.
import BookingWithWaiver from "./BookingWithWaiver.astro";
import BuyVoucher from "./BuyVoucher.astro";
import MembershipForm from "./MembershipForm.astro";

export { BookingWithWaiver, BuyVoucher, MembershipForm };
