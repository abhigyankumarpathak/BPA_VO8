import type { Metadata } from "next";
import { WaitingPanel } from "./WaitingPanel";

export const metadata: Metadata = { title: "Waiting for a parent" };

// Where 13–17-year-olds wait until a parent approves their account.
export default function Waiting() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12">
      <WaitingPanel />
    </div>
  );
}
