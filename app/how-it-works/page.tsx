import { inr } from "@/lib/format";
import { HOST_SITE_FEE, quote, STALL_SITE_FEE } from "@/lib/money";
import Link from "next/link";
import type { ReactNode } from "react";

const priced = quote(1800);

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10">
      <p className="text-xs tracking-[0.16em] text-muted uppercase">How a market runs</p>
      <h1 className="mt-2 font-display text-5xl leading-none">A stall page, and the market dates beside it.</h1>
      <p className="mt-4 leading-7">
        A stall website and a host website are both made in this app. Customers order from the stall site. Hosts publish dates on theirs.
        Registration is {inr(STALL_SITE_FEE)} for a stall website and {inr(HOST_SITE_FEE)} for a host website. Gate records that fee. Card collection is not on.
        The live address is a Gate page. A domain, or a subdomain such as kaju.gate, can be saved on the site. Gate does not register that name or change DNS.
      </p>

      <Section title="Five seats at the table">
        <ul className="space-y-3 text-sm leading-6">
          <li>
            <strong>Stall owner.</strong> The chocolate shop, the home kitchen, the dress rail. They sell to people
            who walk up. Gate does not take that sale.
          </li>
          <li>
            <strong>Host.</strong> The person who sells the slots and runs the day. Sometimes that is the mall’s own
            desk or the society secretary. Often it is an agency the venue hired.
          </li>
          <li>
            <strong>Venue.</strong> The mall, society, office, or lawn. The floor is not always the host.
          </li>
          <li>
            <strong>Show partner.</strong> DJ, garba troupe, decorator, anchor, singers. Same event. Different bill.
          </li>
          <li>
            <strong>Visitor.</strong> No account. The event page says when the gates open. They pay each stall.
          </li>
        </ul>
      </Section>

      <Section title="A slot is a piece of floor">
        <p>
          A slot has a size, a price, a count, and a rule for how many stalls of one category can stand in that row.
          A request that is waiting for a yes holds the square, so two people cannot pay for it. When the count is
          zero, the next stall joins a waitlist. The host offers the opening. It does not jump by itself.
        </p>
        <p className="mt-3">
          One business, one stall, one date. The next Saturday in a weekly bazaar is a different market with its own
          count. Booking one does not reserve the next.
        </p>
      </Section>

      <Section title="Who is trusted enough to pay immediately">
        <p>
          The first booking with a host is a request. Nothing is charged. If they accept, the stall has to pay the
          deposit to keep it. After one confirmed booking with that host, the next open slot confirms as soon as the
          deposit is paid.
        </p>
        <p className="mt-3">
          In this preview, Mitti &amp; Cocoa has already sold with the Amanora host, and has not sold at Nyati Estate.
          Book both and the two paths show up.
        </p>
      </Section>

      <Section title="The bill">
        <p>Numbers for an {inr(priced.stallPrice)} craft stall. The host typed 1,800. That is what the host receives.</p>
        <table className="mt-4 w-full text-left text-sm">
          <tbody>
            <Row label="Stall fee" value={`${inr(priced.stallPrice)} to the host`} />
            <Row label="Gate fee" value={`${inr(priced.platformFee)}, 8% on top`} />
            <Row label="Due now" value={`${inr(priced.deposit + priced.platformFee)}, deposit plus fee`} />
            <Row label="Balance" value={`${inr(priced.balance)}, before the market`} />
            <Row label="Show fee" value="Separate. Never folded into a stall." />
          </tbody>
        </table>
        <p className="mt-4">
          The balance is due 48 hours before setup, or 72 hours on a festival date. If someone books inside that
          window, they pay the stall fee and the Gate fee together.
        </p>
        <p className="mt-3">
          Cancel 7 or more days out: everything paid comes back. From 3 days: half the stall fee already paid comes
          back, and the Gate fee stays. Inside 48 hours, or a no-show: the host keeps the stall fee already paid.
          Festival dates move those lines to 10 days, 5 days, and 72 hours. If the host removes a confirmed stall,
          the stall gets a full refund.
        </p>
        <p className="mt-3">
          The host collects the stall fee. Gate records the 8% on top. This app does not move the money.
        </p>
      </Section>

      <Section title="The day itself">
        <p>
          The pass carries the stall number, the setup window, and which gate to use. The host marks arrived or
          no-show. One announcement goes to every confirmed stall — power, rain, a moved gate — which is the message
          that used to land in the WhatsApp group.
        </p>
        <p className="mt-3">
          A hold that nobody accepts, and a deposit that nobody pays, should drop after 6 hours in the live product.
          This preview holds the slot until someone acts, so you can walk the loop slowly.
        </p>
      </Section>

      <Section title="What stays outside Gate">
        <p>
          Gate does not run the event, employ the stalls, or replace a society resolution, a mall vendor rule, or
          FSSAI. Food stalls enter a 14-digit FSSAI number before a host can accept them. The host is still
          responsible for the ground. Product sales at the stall — cash or UPI to the chocolate shop — stay at the
          stall.
        </p>
      </Section>

      <Section title="Walk it">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">
          <li>Open the Saturday bazaar and pay the deposit. The pass appears.</li>
          <li>Open the Nyati Estate lawn and request a stall. Switch to Host and accept it. Switch back and pay.</li>
          <li>On the Saturday food row, chocolates are already at the cap. Join the waitlist.</li>
          <li>From the host desk, send one announcement and book an open DJ or anchor.</li>
          <li>Publish a market of your own. The permission line is required.</li>
        </ol>
        <p className="mt-4">
          <Link href="/events" className="underline decoration-marigold underline-offset-4">
            Go to the markets
          </Link>
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl">{title}</h2>
      <div className="mt-3 leading-7">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-line">
      <th className="py-2 pr-4 font-medium">{label}</th>
      <td className="py-2 text-muted">{value}</td>
    </tr>
  );
}
