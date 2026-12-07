import type { HubContent } from "../../lib/noi-dung-the-alumni";
import { HubCommunity } from "./alumni-card/noi-dung-trang-the";
import "./alumni-card/the-cuu-sinh-vien-moi.css";
import "./alumni-card/doi-chieu-anh-mau.css";
import "./to-chuc-cuu-sinh-vien.css";

export function HomeAlumniOrganizations({ data }: { data: HubContent }) {
  return (
    <section
      className="alumni-hub-page hub-reference-layout home-organizations-reference"
      aria-label="Câu lạc bộ và Ban liên lạc cựu sinh viên"
    >
      <div className="hub-container hub-content">
        <HubCommunity data={data} organizationsOnly />
      </div>
    </section>
  );
}
