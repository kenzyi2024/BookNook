import LegalLayout from './LegalLayout';
import { CONTACT_EMAIL } from '../../lib/contact';

const LAST_UPDATED = 'December 23, 2026';

const H = ({ children }) => (
  <h2 className="font-display font-bold text-xl text-ink mt-8 mb-2">{children}</h2>
);
const P = ({ children }) => <p className="text-stone-600 leading-relaxed mb-3">{children}</p>;

export default function PrivacyPolicy() {
  return (
    <LegalLayout title="Privacy Policy" subtitle={`Last updated ${LAST_UPDATED}`}>
      <P>
        BookNook is a private reading journal. Your library lives on your own device. There are no
        accounts, and we can&rsquo;t see your books, notes or reading habits.
      </P>

      <H>What stays on your device</H>
      <P>
        Your books, reading sessions, ratings, notes, quotes, journal, companion chats, name, photo and settings are
        saved in your browser&rsquo;s storage on the device you use, and nowhere else. If you clear
        that storage or lose the device, we have no copy to give you, so please save a backup file
        from Settings. Backup files contain your notes, so keep them somewhere private.
      </P>

      <H>What leaves your device</H>
      <P>
        <strong>AI features, if you allow them.</strong> BookNook asks before the first use. When you
        use an AI feature, the text it needs, such as book titles, your ratings and progress, or notes,
        quotes and thoughts you ask it to work with, passes through our server to Google&rsquo;s Gemini,
        which writes the answer. We don&rsquo;t store or log that text. Google may use it to improve its
        products, and people who work for Google may read it, so please leave out anything sensitive or private.
        You can turn AI off at any time.
      </P>
      <P>
        <strong>Book search and covers.</strong> Titles and authors are sent to Google Books and Open
        Library to find details and cover pictures, and covers load from their websites. Covers are
        then saved on your device so they show straight away next time.
      </P>
      <P>
        <strong>Flower pictures.</strong> The flowers on your Stats page load from the Cleveland Museum
        of Art&rsquo;s website. Nothing about your books is sent.
      </P>
      <P>
        <strong>Visiting the website.</strong> Our host, Vercel, keeps standard server logs (such as
        IP address and request time), and we use its cookieless, anonymous visit counts.
      </P>
      <P>
        <strong>Music links.</strong> If you add a Spotify or YouTube playlist to the reading timer,
        it loads from that service under its own privacy policy.
      </P>
      <P>We don&rsquo;t sell information, show ads, or use tracking cookies.</P>

      <H>Deleting your data</H>
      <P>
        &ldquo;Erase everything on this device&rdquo; in Settings deletes your library
        immediately. Backup files you saved are yours to delete.
      </P>

      <H>Children</H>
      <P>
        BookNook is not directed to children under 13, and we do not knowingly collect information
        from them.
      </P>

      <H>Changes</H>
      <P>
        We may update this policy from time to time. When we do, we will revise the &ldquo;last
        updated&rdquo; date above.
      </P>

      <H>Contact</H>
      <P>
        Questions about your privacy? Reach us at{' '}
        <a className="text-brand-600 hover:text-brand-700 font-medium" href={`mailto:${CONTACT_EMAIL}`}>
          {CONTACT_EMAIL}
        </a>
        .
      </P>
    </LegalLayout>
  );
}
