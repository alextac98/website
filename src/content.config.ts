import { glob } from "astro/loaders";
import { defineCollection, z } from "astro:content";

const commonFields = {
  title: z.string(),
  description: z.string(),
  meta_title: z.string().optional(),
  date: z.date().optional(),
  image: z.string().optional(),
  draft: z.boolean(),
};

// Post collection schema
const blogCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/blog" }),
  schema: z.object({
    title: z.string(),
    meta_title: z.string().optional(),
    description: z.string().optional(),
    date: z.date().optional(),
    image: z.string().optional(),
    show_image: z.boolean().default(true),
    author: z.string().default("Alex Tacescu"),
    categories: z.array(z.string()).default(["others"]),
    tags: z.array(z.string()).default(["others"]),
    draft: z.boolean().optional(),
  }),
});

// Pages collection schema
const pagesCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/pages" }),
  schema: z.object({
    ...commonFields,
  }),
});

// Projects collection schema
const projectsCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/projects" }),
  schema: z.object({
    title: z.string(),
    meta_title: z.string().optional(),
    description: z.string().optional(),
    date: z.date().optional(),
    image: z.string().optional(),
    thumbnail_image: z.string().optional(),
    thumbnail_dark_image: z.string().optional(),
    dark_image: z.string().optional(),
    show_image: z.boolean().default(true),
    wide_image: z.boolean().default(false),
    categories: z.array(z.string()).default(["others"]),
    tags: z.array(z.string()).default(["others"]),
    featured: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

// Awards collection schema
const awardsCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/awards" }),
  schema: z.object({
    title: z.string(),
    meta_title: z.string().optional(),
    description: z.string().optional(),
    date: z.date().optional(),
    image: z.string().optional(),
    show_image: z.boolean().default(true),
    categories: z.array(z.string()).default(["others"]),
    tags: z.array(z.string()).default(["others"]),
    featured: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

// about collection schema
const aboutCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/about-me" }),
  schema: z.object({
    ...commonFields,
    show_image: z.boolean().default(true),
  }),
});

// Homepage collection schema
const homepageCollection = defineCollection({
  loader: glob({ pattern: "**/-*.{md,mdx}", base: "src/content/homepage" }),
  schema: z.object({
    description: z.string(),
    image: z.string(),
    banner: z.object({
      title: z.string(),
      paragraphs: z.array(z.string()),
    }),
    story: z.object({
      title: z.string(),
      moments: z.array(
        z.object({
          paragraphs: z.array(z.string()),
          image: z.string(),
          alt: z.string(),
          caption: z.string(),
          url: z.string(),
          video: z.boolean().default(false),
        }),
      ),
      link: z.object({ label: z.string(), url: z.string() }),
    }),
  }),
});

// Call to Action collection schema
const ctaSectionCollection = defineCollection({
  loader: glob({
    pattern: "call-to-action.{md,mdx}",
    base: "src/content/sections",
  }),
  schema: z.object({
    enable: z.boolean(),
    title: z.string(),
    description: z.string(),
    button: z.object({
      enable: z.boolean(),
      label: z.string(),
      link: z.string(),
    }),
  }),
});

// Testimonials Section collection schema
const testimonialSectionCollection = defineCollection({
  loader: glob({
    pattern: "testimonial.{md,mdx}",
    base: "src/content/sections",
  }),
  schema: z.object({
    enable: z.boolean(),
    title: z.string(),
    description: z.string(),
    testimonials: z.array(
      z.object({
        name: z.string(),
        avatar: z.string(),
        designation: z.string(),
        content: z.string(),
      }),
    ),
  }),
});

// Export collections
export const collections = {
  // Pages
  resume: defineCollection({
    loader: glob({ pattern: "-index.mdx", base: "src/content/resume" }),
    schema: z.object({
      ...commonFields,
      name: z.string(),
      email: z.string().email(),
      location: z.string(),
      phone: z.string().optional(),
    }),
  }),
  homepage: homepageCollection,
  blog: blogCollection,
  pages: pagesCollection,
  "about-me": aboutCollection,
  projects: projectsCollection,
  awards: awardsCollection,

  // sections
  ctaSection: ctaSectionCollection,
  testimonialSection: testimonialSectionCollection,
};
