import { entryRoute } from "@/lib/entry-route";

const { generateStaticParams, generateMetadata, Page } = entryRoute("projects");

export const dynamicParams = false;

export { generateMetadata, generateStaticParams };

export default Page;
