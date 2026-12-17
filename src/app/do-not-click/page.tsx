import { PrankLoader } from "./prank-loader";
import { SpaceBackdrop } from "./space-backdrop";

export default function DoNotClickPage() {
  return (
    <main id="main" className="prank">
      <SpaceBackdrop moon="rise" />
      <PrankLoader />
    </main>
  );
}
