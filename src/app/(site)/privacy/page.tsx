import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { AnalyticsChoiceReset } from "@/components/analytics/google-analytics";
import { pageMetadata } from "@/lib/seo";

const UPDATED = "2026-12-12";
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "How TypeGenius handles your data: results stay on your device unless you create an account, what is public on leaderboards and races, and how analytics work.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Privacy policy", path: "/privacy" },
        ]}
      />
      <div className="wrap">
        <article className="sx-article">
          <h1>Privacy Policy</h1>
          <p className="sx-lead">
            Short version: you can use TypeGenius without an account, and then your results stay in your
            own browser. Last updated {UPDATED}.
          </p>

          <h2>On your device</h2>
          <p>
            Your typing results, practice counters, custom tests, theme and other settings are saved in
            your browser&rsquo;s local storage on your own device. That data does not leave your device
            unless you create an account. Clearing your browser data, or using the clear option on the{" "}
            <Link href="/history">History</Link> page, removes it.
          </p>

          <h2>If you create an account</h2>
          <p>
            We store your email address, an optional name, and the data you choose to sync so it follows
            you across devices: results, custom tests, certificates, game stats, practice counters and
            settings. Sign-in is handled by Supabase, our database and authentication provider; your
            password is never visible to us in plain text.
          </p>

          <h2>What is public</h2>
          <ul>
            <li>
              <strong>Leaderboards.</strong> Only if you choose to join. Your public nickname, country and
              scores are shown. Your name and email are never shown.
            </li>
            <li>
              <strong>Live races.</strong> Other players in the same race can see your nickname and your
              live typing progress while it runs.
            </li>
            <li>
              <strong>Certificates.</strong> A certificate you generate while signed in can be looked up by
              anyone who has its verification code.
            </li>
          </ul>

          <h2>Fair-play checks</h2>
          <p>
            To keep the leaderboards fair, tests submitted for ranking include the timing of each
            keystroke (never which keys you pressed). The server uses it to check that a result really
            reflects human typing.
          </p>

          <h2>Analytics</h2>
          <p>
            We use Vercel Web Analytics and Speed Insights to count page views and measure how fast pages
            load. They do not use advertising and do not build a profile of you. If Google Analytics is
            switched on for this site, it loads only after you accept it in the banner shown at the bottom
            of the page, and you can decline.
          </p>
          <p>
            We also keep our own simple visit statistics, without cookies: the page you opened, the
            country your connection comes from, your device type, browser and operating system, and
            which website sent you. Your IP address is used only to work out the country and is never
            stored. To count unique visitors we use a random value that changes every day and cannot be
            traced back to you or followed from one day to the next. Visits from browsers that send Do
            Not Track or Global Privacy Control are not counted.
          </p>
          <AnalyticsChoiceReset />

          <h2>Cookies and local storage</h2>
          <p>
            We use local storage for your theme, settings, results and analytics choice, and a sign-in
            session if you have an account. We do not use advertising cookies. TypeGenius does not
            currently show ads; if that changes, this policy will be updated first.
          </p>

          <h2>Your choices</h2>
          <p>
            You can use every feature without an account, decline analytics, and clear your local data at
            any time. To ask for your account data to be deleted or exported
            {CONTACT_EMAIL ? (
              <>
                , email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              </>
            ) : (
              ", use the contact details on this site"
            )}
            .
          </p>

          <h2>Children</h2>
          <p>
            TypeGenius is a general-audience typing site and is not directed at children under 13. We do
            not knowingly collect personal data from them.
          </p>

          <h2>Changes</h2>
          <p>If this policy changes, the date at the top of this page changes with it.</p>
        </article>
      </div>
    </>
  );
}
