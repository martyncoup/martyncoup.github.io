# Jekyll Atlantic - Jekyll + Tailwind Starter Theme

Atlantic is a beutiful minimal blog theme for Jekyll. It is an excellent Jekyll + Tailwind boilerplate to start from.

[Live Demo](https://jekyll-atlantic.netlify.app/) | [Zerostatic Themes](https://www.zerostatic.io/theme/jekyll-atlantic/)

![Jekyll Atlantic Theme screenshot](https://www.zerostatic.io/theme/jekyll-atlantic/jekyll-atlantic-screenshot.png)

## Theme features

<img width="18" height="18" src="https://jamstackthemes.dev/images/icons/jekyll.svg" /> [Jekyll](https://jekyllrb.com/) 4.1+
<img width="18" height="18" src="https://jamstackthemes.dev/images/icons/tailwind.svg" /> [Tailwind CSS](https://tailwindcss.com/docs) v2.2+
<img width="18" height="18" src="https://jamstackthemes.dev/images/icons/postcss.svg" /> [PostCSS](https://postcss.org/) 8.3+

- Uses PostCSS with autoprefixer, nested css, cssnano (minify css) 
- Works with native Jekyll commands `jekyll serve` and `jekyll build`
- Correctly uses Tailwind to purge CSS in production
- Full blog functionality
- Beautfifuly designed responsive blog and post layouts
- Blog categories
- Blog authors (multiple)
- Blog pagination
- Ready to deploy to Netlify
- Responsive design
- Responsive menu
- 100/100 Google Lighthouse speed score ⚡
- 100/100 Google Lighthouse seo score 🏆
- 94/100 Google Lighthouse accessibility score (but this is just because of the green text color contrast)
- Page size is 10KB without images, can you believe it?? 🔥
- Robust example content included
- Royalty free illustrations included
- Netlify & Github Pages ready

## Installation

### Installing Ruby & Jekyll
 
If this is your first time using Jekyll, please follow the [Jekyll docs](https://jekyllrb.com/docs/installation/) and make sure your local environment (including Ruby) is setup correctly.

### Installing Theme

Download or clone the theme.

To run the theme locally, navigate to the theme directory and run:

To use Tailwind and PostCSS:

```
npm install
```

```
bundle install
``` 

To start the Jekyll local development server.

```
bundle exec jekyll serve
``` 

To build the theme.
 
```
bundle exec jekyll build
```

### Reading time and pagination

Post reading time is estimated at 200 words per minute, rounded up to at least
one minute. To override the estimate, add a positive whole number of minutes to
a post's front matter:

```yaml
reading_time: 5
```

Set `paginate` in `_config.yml` to change how many posts appear on each home
page.

### Reader features

The theme follows the reader's system preference until they choose light or
dark mode. Their choice is stored in the browser.

Search runs in the browser against a generated index of published post titles,
descriptions, categories, and content. Related posts share at least one category
and are shown newest first. The RSS feed at `/feed.xml` contains the 20 most
recent posts. Set `url` and `baseurl` in `_config.yml` for the deployment
address so that feed links point to the correct site.

## Pre-deployment checks

The GitHub Pages workflow runs the JavaScript tests, builds the site, then
checks the generated HTML before deployment. The generated-site check verifies
local links and fragments, image `alt` attributes, document language, and
accessible names for links, buttons, and form controls. Featured images are
treated as decorative unless a post sets `image_alt` in its front matter.

Run the same checks locally after building the site:

```bash
npm test
bundle exec jekyll build
npm run check:site
```

For GitHub Pages project sites, pass the deployment base path to the site check:

```bash
npm run check:site -- --baseurl "/repository-name"
```

## Deployment

### Netlify

Use Netlify to deploy this theme. This theme contains a valid and tested `netlify.toml`

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/zerostaticthemes/jekyll-atlantic-theme)

### Github Pages
This theme has been tested to work with Github Pages (and Github Project Pages). When using Github Pages you will need to update the `baseurl` in the `_config.yml` otherwise all the css, images and paths will be broken.

For example the site https://zerostaticthemes.github.io/jekyll-atlantic-theme would have `baseurl: "/jekyll-atlantic-theme/"`

## Extras

### License

- Don't create ports or new versions of this theme without asking me
- You can't re-distribute or re-sell this theme as your own template

### Credits 

- Beautiful royalty free Illustrations by Icons8 - https://icons8.com/illustrations/style--pixeltrue
- Stock images by Unsplash - https://unsplash.com/
- Feature icons by Noun Project - https://thenounproject.com/

### Other Jekyll Themes by Zerostatic

- [Jekyll Serif](https://github.com/zerostaticthemes/jekyll-serif-theme) - Open Source
- [Jekyll Advance](https://www.zerostatic.io/theme/jekyll-advance/) - Premium
- [Jekyll Curate](https://github.com/zerostaticthemes/jekyll-curate) - Premium
- [Jekyll Origin](https://www.zerostatic.io/theme/jekyll-origin/) - Premium

🇦🇺 **Made in Australia** by Robert Austin - Support our work - **Star this repo** ⭐

<a href="https://www.buymeacoffee.com/zerostatic" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>
