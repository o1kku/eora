import { entryRoute } from "@/lib/entry-route";

const { generateStaticParams, Image } = entryRoute("projects");

export const dynamic = "force-static";

export const dynamicParams = false;

export { contentType, size } from "@/lib/share-image";

export { generateStaticParams };

export default Image;
