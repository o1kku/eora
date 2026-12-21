type UpToThree<T> = readonly [] | readonly [T] | readonly [T, T] | readonly [T, T, T];

/** Slugs of src/content/projects/*.mdx, shown in this order under "Selected projects" on the home page. */
export const selectedProjects: UpToThree<string> = ["example"];
