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
- `src/components/*.tsx`: React, for the parts that need interaction. Only `ContactButton`, `PortfolioBrowser` and `ProductView` run in the browser.
- `src/content/case-studies/*.mdx`: case studies. `draft: true` keeps one out of production, and `hideFromIndex: true` publishes it but leaves it off the portfolio page.
- `src/content/portfolio/projectlist.ts`: every other portfolio project.
- **External and email links open in a new tab.** Give them `target="_blank" rel="noreferrer"`. In MDX, write them as `<a>` tags, because Markdown links open in the same tab. Links within the site stay in the same tab.

### Shop

- Products live in Square, not here. `/shop` and `/shop/<slug>` are built when someone visits, then cached by Netlify for about a minute.
- Settings are in `.env` (copy `.env.example`). The token and location ID have to come from the same Square account, sandbox or production. With no keys, `npm run dev` shows made-up products and the live site shows none.
- `src/lib/square.ts` talks to Square, `products.ts` works out prices and availability, and `savedProducts.ts` keeps the last list for when Square is down.
- `node --env-file=.env scripts/square-setup.mjs` creates the custom fields in a Square account. Add `--samples` for sample products (sandbox only).

#### Setting up products in Square

- **Website mode** is Stocked, Made to order or Quote. Blank keeps the item off the site.
- **Stock tracking** is set on each variation and decides what happens at zero. On, it sells out. Off, it's made to order, if the item's Website mode is "Made to order". A variation named exactly "Made to order" always is.
- **Variations** become the "Choose one" dropdown, grouped by availability. A photo on a variation shows when it's picked.
- **Modifier sets** are listed under "Made-to-order choices", with any extra charge. They only show when the item can be made to order. Every option in a set shows, even one hidden from online ordering in Square.
- **Lead time** shows as typed, also only when the item can be made to order.
- **Design credit** shows under the description, for designs by other people. Write links as `[text](https://...)`. No other Markdown works there.
- **Website slug** sets the end of the page's address. Blank uses the item's name.
- **Color parts** and **Customization fee** aren't used yet.

### Modals

- Each React island that opens a modal wraps itself in `ModalProvider`.
- `useModal()` from `src/components/modal/useModal.ts` returns `{ openModal, closeModal, openConfirm }`.
- `Modal` handles the focus trap, scroll lock, Escape to close, and click outside to close.
