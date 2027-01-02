# Alex Tacescu - Personal Website

My personal website, project showcase, and blog! Built with Astro, TailwindCSS, and TypeScript.

**Live Site:** [alextac.com](https://alextac.com)

## About

I'm the Founder & CEO of [Lotru](https://lotru.com), where we're building [Merlin](https://lotru.com/merlin), a private AI assistant for the home. Previously, I was Director of Software at [Inversion](https://www.inversionspace.com/) and worked on Falcon flight software at SpaceX.

Here's what you'll find on the site.

- **Projects** - Showcasing robotics and software projects including Project Maverick, SmallKat, and more
- **Awards** - Recognition including appearances on The Tonight Show, Intel ISEF awards, and NASA competitions
- **Blog** - Technical articles on development tools, 3D printing, and operating systems
- **About** - My background, experience, and journey in engineering

## Tech Stack

- [Astro](https://astro.build/) - Static site generator
- [TailwindCSS](https://tailwindcss.com/) - Utility-first CSS framework
- [TypeScript](https://www.typescriptlang.org/) - Type-safe JavaScript
- [React](https://reactjs.org/) - For interactive components
- [MDX](https://mdxjs.com/) - Markdown with JSX support

## Getting Started

### Prerequisites

- Node.js 22.17+ or 24 LTS
- pnpm or npm

### Development Commands

```bash
pnpm run dev      # Start dev server with hot reload
pnpm run build    # Build for production
pnpm run preview  # Preview production build
pnpm run check    # Type check Astro files
pnpm run format   # Format code with Prettier
pnpm install    # Install dependencies

# Or use npm instead of pnpm for all commands
```

## Project Structure

```
website/
├── public/
│   └── images/         # Static images
├── src/
│   ├── config/         # Site configuration (menu, social, etc.)
│   ├── content/        # Content collections (blog, projects, awards)
│   ├── layouts/        # Layout components
│   ├── pages/          # Page routes
│   └── styles/         # Global styles
├── astro.config.mjs    # Astro configuration
└── package.json
```

## Content Management

Content is managed through Markdown/MDX files in the `src/content/` directory:

- `blog/` - Blog posts
- `projects/` - Project showcases
- `awards/` - Award and recognition entries
- `about/` - About page content
- `homepage/` - Homepage content
- [`resume/-index.mdx`](src/content/resume/-index.mdx) - Edit the web résumé and PDF together here. Set the logo's `preview` to an object with a `src` and `caption`, or wrap a project link in `<Photo>`. Image paths start at `/images/` and refer to files in `public/images/`. The phone number appears only in the PDF and print layout, but is part of the public HTML.

### Résumé PDF

Open `/resume` and select **Open PDF**. The [Astro integration](scripts/resumePdf.ts) renders the page with its [print styles](src/styles/resume.css) on demand during development and writes `dist/Alex-Tacescu-Resume.pdf` during a production build. Keep the generated PDF out of version control.

The renderer uses bundled Chromium on x64 Linux and installed Chrome on other platforms. Set `CHROMIUM_PATH` to use a specific browser executable.

The [Amazon Robotics](https://commons.wikimedia.org/wiki/File:Amazon_Robotics_logo.svg) and [Tesla](https://commons.wikimedia.org/wiki/File:Tesla_Motors_Logo.svg) wordmarks come from Wikimedia Commons. [Bill Ingalls photographed the DART launch for NASA](https://images.nasa.gov/details/NHQ202111230025).

### Résumé preview photos

- Inversion and WPI use the site's existing photos of Ray in orbit (courtesy of Inversion) and the SmallKat project.
- The Zenith flight computer photo is from [Inversion’s public photo set](https://x.com/InversionSpace/status/2120221071043613103/photo/4).
- SpaceX photographed the [Crew-4 launch](https://www.nasa.gov/image-article/spacex-falcon-9-rocket-launches-with-dragon-freedom-crew-ship-4/).
- [Amazon's fulfillment center gallery](https://www.aboutamazon.com/news/operations/amazon-robotics-robots-fulfillment-center) shows robotic picking and package sorting. These images illustrate the work environment.
- Steve Jurvetson photographed [New Teslas at the factory](https://commons.wikimedia.org/wiki/File:New_Teslas_at_the_factory.jpg) and [Tesla auto bots](https://commons.wikimedia.org/wiki/File:Tesla_auto_bots.jpg). Both photos are licensed under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) and resized and converted to WebP for the site.

## Configuration

Site configuration is stored in `src/config/`:

- `config.json` - Site metadata, settings, and SEO
- `menu.json` - Navigation structure
- `social.json` - Social media links

## License

MIT License - See [LICENSE](./LICENSE) for details.

## Contact

- **Twitter/X:** [@alextac98](https://twitter.com/alextac98)
- **GitHub:** [alextac98](https://github.com/alextac98)
- **LinkedIn:** [Alex Tacescu](https://www.linkedin.com/in/alex-tacescu/)
- **YouTube:** [Alex Tacescu](https://www.youtube.com/alextacescu)
