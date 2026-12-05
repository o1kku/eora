import { shareImage } from "@/lib/share-image";
import { site } from "@/lib/site";

export { contentType, size } from "@/lib/share-image";
export const alt = `${site.name}: ${site.description}`;

export default function Image() {
  return shareImage(site.name, site.description);
}
