import { entryRoute } from "@/lib/entry-route";

const { generateStaticParams, generateMetadata, Page } = entryRoute("writing");

export const dynamicParams = false;

export { generateMetadata, generateStaticParams };

export default Page;
