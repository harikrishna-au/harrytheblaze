import { Outlet } from "react-router-dom";

/** The live match: the code editor takes the whole screen, with no site chrome. */
export default function SessionFrame() {
  return (
    <div className="arena min-h-screen">
      <Outlet />
    </div>
  );
}
