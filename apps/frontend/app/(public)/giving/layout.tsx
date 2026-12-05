import type { ReactNode } from "react";
import "../../giving.css";

export default function GivingLayout({ children }: { children: ReactNode }) {
  return <div className="giving">{children}</div>;
}
