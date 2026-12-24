# Meganopteryx DOTCOM

An Astro + React + TypeScript site

Welcome to my website! I'm bullying Claude into helping me with this one sometimes. It's a work in progress. 

It used to be a client-rendered React app. Now Astro builds every page to real HTML, so search engines and AI tools can actually read it.

There's a balance between using the most up-to-date CSS styles and React tech, and getting the thing done, as usual. As soon as you publish something, it's out of date. The endless struggle.

## ✨ Expect weird random changes! ✨

I get to be indecisive on this project!

Maybe/maybe not.

## Running it

Needs the Node version in `.nvmrc` (`nvm use` picks it up).

- `npm run dev`: dev server at http://localhost:5173, drafts included
- `npm run build`: type check, then build to `dist/`
- `npm run preview`: serve the built site locally
- `npm run lint`: ESLint for the React and TypeScript files

## How it's put together (Claude notes)

- `src/pages/`: one file per URL. Files starting with `_` are page styles, not pages.
- `src/components/*.astro`: plain HTML at build time, no browser JavaScript.
- `src/components/*.tsx`: React, for the parts that need interaction. Only `ContactButton` and `PortfolioBrowser` run in the browser.
- `src/content/case-studies/*.mdx`: case studies. `draft: true` keeps one out of production, and `hideFromIndex: true` publishes it but leaves it off the portfolio page and the blog list.
- `src/content/blog/*.mdx`: blog posts. The filename becomes the URL. Copy `sample-post.mdx` to start one, put its pictures in `public/blog/<post name>/`, and remove `draft: true` to publish. `/blog` and `/rss.xml` list posts and case studies together, newest first.
- `src/content/portfolio/projectlist.ts`: every other portfolio project.

### Modals

- Each React island that opens a modal wraps itself in `ModalProvider`.
- `useModal()` from `src/components/modal/useModal.ts` returns `{ openModal, closeModal, openConfirm }`.
- `Modal` handles the focus trap, scroll lock, Escape to close, and click outside to close.
