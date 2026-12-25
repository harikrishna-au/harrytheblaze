import { Page, PageHeader } from "../ui";
import { TEST_USERS, loadTestUser, useDb } from "./db";

/** /test in `npm run dev:ui`: switch to a ready-made student. Not in the live build. */
export default function TestStudents() {
  const { user } = useDb();
  return (
    <Page title="Test students" narrow>
      <PageHeader
        back={{ to: user ? "/today" : "/", label: "Back" }}
        title="Test students"
        sub="Switch to a sample student to test any state of the site."
      />
      <p className="st-note">Current state: {user ? `signed in as ${user.name}` : "signed out"}.</p>
      <div className="st-stack">
        {Object.entries(TEST_USERS).map(([id, t]) => (
          <div key={id} className="st-tight">
            <button type="button" className="st-btn wide" onClick={() => loadTestUser(id)}>
              {t.label}
            </button>
            <p className="st-small">{t.note}</p>
          </div>
        ))}
      </div>
    </Page>
  );
}
