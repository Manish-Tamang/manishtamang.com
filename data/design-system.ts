export interface Prop {
  name: string
  type: string
  default?: string
  text: string
}

export interface Example {
  demo: string
  title: string
  text?: string
  code?: false
}

export interface Entry {
  slug: string
  name: string
  text: string
  source?: string
  examples: Example[]
  props?: Prop[]
}

export interface Group {
  label: string
  entries: Entry[]
}

export const groups: Group[] = [
  {
    label: "Foundations",
    entries: [
      {
        slug: "colors",
        name: "Colors",
        text: "Every color is a token, so light and dark themes switch in one place.",
        source: "styles/tokens.css",
        examples: [
          { demo: "colors-surfaces", title: "Surfaces and text", code: false },
          { demo: "colors-accents", title: "Accents", code: false },
        ],
      },
      {
        slug: "typography",
        name: "Typography",
        text: "Inter for reading, MyFont for personality and mono for details.",
        source: "styles/tokens.css",
        examples: [
          { demo: "type-fonts", title: "Fonts" },
          { demo: "type-scale", title: "Scale" },
          { demo: "type-weights", title: "Weights" },
        ],
      },
      {
        slug: "icons",
        name: "Icons",
        text: "Inline SVG components that take the text color and any size class.",
        source: "components/icons",
        examples: [{ demo: "icons-all", title: "All icons", code: false }],
      },
      {
        slug: "motion",
        name: "Motion",
        text: "A soft ease-out by default, and a small overshoot for playful things.",
        source: "styles/tokens.css",
        examples: [{ demo: "motion-easing", title: "Easing curves" }],
      },
      {
        slug: "sounds",
        name: "Sounds",
        text: "Short sounds made in the browser, with no audio files. They follow the visitor's mute setting.",
        source: "lib/client/sound.ts",
        examples: [{ demo: "sounds-all", title: "All sounds" }],
      },
    ],
  },
  {
    label: "Components",
    entries: [
      {
        slug: "badge",
        name: "Badge",
        text: "A small label for status or category.",
        source: "components/ui/Badge.astro",
        examples: [{ demo: "badge-variants", title: "Variants" }],
        props: [{ name: "variant", type: '"default" | "outline" | "accent"', default: '"default"', text: "Visual style" }],
      },
      {
        slug: "blur-image",
        name: "Blur image",
        text: "An image that shows a soft preview of itself while it loads.",
        source: "components/ui/BlurImage.astro",
        examples: [{ demo: "blur-image-default", title: "Default" }],
        props: [
          { name: "src", type: "ImageMetadata", text: "An imported image" },
          { name: "alt", type: "string", text: "Description of the image" },
          { name: "position", type: "string", text: "Crop position for object-cover images" },
          { name: "defer", type: "boolean", default: "false", text: "Wait until the image is near the screen" },
        ],
      },
      {
        slug: "breadcrumbs",
        name: "Breadcrumbs",
        text: "A trail built from the page address.",
        source: "components/layout/Breadcrumbs.astro",
        examples: [{ demo: "breadcrumbs-default", title: "Default" }],
        props: [{ name: "current", type: "string", text: "Label for the last crumb" }],
      },
      {
        slug: "button",
        name: "Button",
        text: "A button, or a link that looks like one.",
        source: "components/ui/Button.astro",
        examples: [
          { demo: "button-variants", title: "Variants" },
          { demo: "button-sizes", title: "Sizes" },
          { demo: "button-icon", title: "With an icon" },
          { demo: "button-disabled", title: "Disabled" },
        ],
        props: [
          { name: "variant", type: '"primary" | "secondary" | "outline" | "ghost"', default: '"primary"', text: "Visual style" },
          { name: "size", type: '"sm" | "md" | "icon"', default: '"md"', text: "Height and padding" },
          { name: "href", type: "string", text: "Renders a link instead of a button" },
        ],
      },
      {
        slug: "card",
        name: "Card",
        text: "A bordered container, with an optional link over the whole card.",
        source: "components/ui/Card.astro",
        examples: [
          { demo: "card-static", title: "Static" },
          { demo: "card-link", title: "Link" },
        ],
        props: [{ name: "href", type: "string", text: "Makes the whole card a link" }],
      },
      {
        slug: "dialog",
        name: "Dialog",
        text: "The native dialog element with a smooth open and a faster close. Add the modal and modal-pop classes.",
        source: "styles/global.css",
        examples: [{ demo: "dialog-default", title: "Default" }],
      },
      {
        slug: "input",
        name: "Input",
        text: "A single-line text field. It accepts every native input attribute.",
        source: "components/ui/Input.astro",
        examples: [
          { demo: "input-default", title: "Default" },
          { demo: "input-form", title: "In a form" },
          { demo: "input-disabled", title: "Disabled" },
        ],
      },
      {
        slug: "kbd",
        name: "Kbd",
        text: "A keyboard key.",
        source: "components/ui/Kbd.astro",
        examples: [{ demo: "kbd-default", title: "Default" }],
      },
      {
        slug: "link",
        name: "Link",
        text: "A text link. Links to other sites are detected from the address.",
        source: "components/ui/Link.astro",
        examples: [{ demo: "link-variants", title: "Variants" }],
        props: [
          { name: "href", type: "string", text: "Where the link goes" },
          { name: "variant", type: '"inline" | "nav"', default: '"inline"', text: "Inside text, or standalone and muted" },
        ],
      },
      {
        slug: "reorder-list",
        name: "Reorder list",
        text: "Rows move apart to show where the dragged one will land. The order is saved in the browser.",
        source: "lib/client/reorder.ts",
        examples: [{ demo: "reorder-default", title: "Default", text: "Drag the dots, or focus them and use the arrow keys." }],
        props: [
          { name: "data-reorder", type: "string", text: "On the list. The key the order is saved under" },
          { name: "data-reorder-item", type: "string", text: "On each row. A unique name" },
          { name: "data-reorder-handle", type: "attribute", text: "On the part that starts a drag" },
        ],
      },
      {
        slug: "separator",
        name: "Separator",
        text: "A dashed line between sections.",
        source: "components/ui/Separator.astro",
        examples: [{ demo: "separator-default", title: "Default" }],
      },
      {
        slug: "slider",
        name: "Slider",
        text: "Drags freely, then glides to the closest stop. It drives a CSS variable inside a Demo.",
        source: "components/blog/demo/Slider.astro",
        examples: [{ demo: "slider-default", title: "Default" }],
        props: [
          { name: "label", type: "string", text: "Text beside the slider" },
          { name: "var", type: "string", text: "CSS variable to set" },
          { name: "stops", type: "number[]", text: "Values it settles on" },
          { name: "min, max, step, value", type: "number", text: "Range, keyboard step and starting value" },
          { name: "unit", type: "string", default: '""', text: "Added to the CSS value" },
          { name: "suffix", type: "string", default: '""', text: "Added to the number shown" },
          { name: "digits", type: "number", default: "2", text: "Decimals shown" },
        ],
      },
      {
        slug: "sound-toggle",
        name: "Sound toggle",
        text: "Mutes or unmutes interface sounds and remembers the choice.",
        source: "components/layout/SoundToggle.astro",
        examples: [{ demo: "sound-toggle-default", title: "Default" }],
      },
      {
        slug: "tabs",
        name: "Tabs",
        text: "A row of options that sets a CSS variable or a state on the Demo around it.",
        source: "components/blog/demo/Tabs.astro",
        examples: [{ demo: "tabs-default", title: "Default" }],
        props: [
          { name: "label", type: "string", text: "Name for screen readers" },
          { name: "options", type: "{ label, value }[]", text: "The choices" },
          { name: "selected", type: "string", text: "Value picked at the start" },
          { name: "var", type: "string", text: "CSS variable to set. Without it, the Demo's state changes" },
        ],
      },
      {
        slug: "textarea",
        name: "Textarea",
        text: "A multi-line text field. It accepts every native textarea attribute.",
        source: "components/ui/Textarea.astro",
        examples: [{ demo: "textarea-default", title: "Default" }],
      },
      {
        slug: "theme-switcher",
        name: "Theme switcher",
        text: "A key switch for light and dark. It follows the device until someone picks a side.",
        source: "components/layout/ThemeSwitcher.astro",
        examples: [{ demo: "theme-switcher-default", title: "Default" }],
      },
      {
        slug: "tooltip",
        name: "Tooltip",
        text: "One tooltip glides between the items of a group instead of blinking on and off.",
        source: "lib/client/tooltip.ts",
        examples: [{ demo: "tooltip-default", title: "Default" }],
        props: [
          { name: "data-tips", type: "number", default: "8", text: "On the group. Gap above the item in pixels" },
          { name: "title or data-tip", type: "string", text: "On each item. The tooltip text" },
          { name: "data-tip-wide", type: "boolean", text: "On an item with a sentence or two. Wraps the text, and also opens on tap" },
        ],
      },
      {
        slug: "video-player",
        name: "Video player",
        text: "Plays MP4 files or YouTube videos in the same frame.",
        source: "components/ui/VideoPlayer.astro",
        examples: [{ demo: "video-player-youtube", title: "YouTube" }],
        props: [
          { name: "src", type: "string", text: "Video address, or a YouTube id" },
          { name: "youtube", type: "boolean", default: "false", text: "Treat src as a YouTube video" },
          { name: "poster", type: "ImageMetadata | string", text: "Image shown before playing" },
          { name: "title", type: "string", text: "Name for screen readers" },
          { name: "ratio", type: "number", default: "16 / 9", text: "Width divided by height" },
        ],
      },
      {
        slug: "wash-frame",
        name: "Wash frame",
        text: "A soft color wash framing a frosted card.",
        source: "components/ui/WashFrame.astro",
        examples: [{ demo: "wash-frame-tones", title: "Tones" }],
        props: [
          { name: "tone", type: '"meadow" | "iris" | "dawn" | "sun"', default: '"meadow"', text: "Color of the wash" },
          { name: "inner", type: "string", default: '"p-5"', text: "Classes for the inner card" },
        ],
      },
    ],
  },
  {
    label: "Writing",
    entries: [
      {
        slug: "callout",
        name: "Callout",
        text: "A note, tip or warning inside a post.",
        source: "components/blog/mdx/Callout.astro",
        examples: [{ demo: "callout-tones", title: "Tones" }],
        props: [
          { name: "tone", type: '"note" | "tip" | "warning" | "danger"', default: '"note"', text: "Color and icon" },
          { name: "title", type: "string", text: "Optional title line" },
        ],
      },
      {
        slug: "details",
        name: "Details",
        text: "A question that opens to show its answer.",
        source: "components/blog/mdx/Details.astro",
        examples: [{ demo: "details-default", title: "Default" }],
        props: [
          { name: "summary", type: "string", text: "The line that is always visible" },
          { name: "open", type: "boolean", default: "false", text: "Start opened" },
        ],
      },
      {
        slug: "figure",
        name: "Figure",
        text: "An image with a caption.",
        source: "components/blog/mdx/Figure.astro",
        examples: [{ demo: "figure-default", title: "Default" }],
        props: [{ name: "caption", type: "string", text: "Text under the image" }],
      },
      {
        slug: "file-tree",
        name: "File tree",
        text: "Folders and files from indented text. A # adds a note.",
        source: "components/blog/mdx/FileTree.astro",
        examples: [{ demo: "file-tree-default", title: "Default" }],
        props: [{ name: "tree", type: "string", text: "One path per line, indented by two spaces" }],
      },
      {
        slug: "heading",
        name: "Heading",
        text: "Headings where the level and the visual size are separate.",
        source: "components/typography/Heading.astro",
        examples: [
          { demo: "heading-levels", title: "Levels" },
          { demo: "heading-sizes", title: "Sizes" },
        ],
        props: [
          { name: "level", type: "1 | 2 | 3 | 4", default: "2", text: "Which heading tag to use" },
          { name: "size", type: '"4xl" | "3xl" | "title" | "2xl" | "xl" | "lg" | "base"', text: "Visual size. Picked from the level by default" },
        ],
      },
      {
        slug: "link-card",
        name: "Link card",
        text: "A larger link with a description, laid out in a Grid.",
        source: "components/blog/mdx/LinkCard.astro",
        examples: [{ demo: "link-card-default", title: "In a grid" }],
        props: [
          { name: "href", type: "string", text: "Where the card goes" },
          { name: "title", type: "string", text: "Main line" },
          { name: "description", type: "string", text: "Second line" },
        ],
      },
      {
        slug: "prose",
        name: "Prose",
        text: "Styles plain HTML from Markdown, such as blog posts.",
        source: "components/typography/Prose.astro",
        examples: [
          { demo: "prose-default", title: "Default" },
          { demo: "prose-table", title: "Borderless, with a table" },
        ],
      },
      {
        slug: "steps",
        name: "Steps",
        text: "Numbered instructions. Each h3 starts a new step.",
        source: "components/blog/mdx/Steps.astro",
        examples: [{ demo: "steps-default", title: "Default" }],
      },
      {
        slug: "text",
        name: "Text",
        text: "Body text in four sizes and two tones.",
        source: "components/typography/Text.astro",
        examples: [{ demo: "text-sizes", title: "Sizes and tones" }],
        props: [
          { name: "as", type: '"p" | "span" | "div"', default: '"p"', text: "Tag to use" },
          { name: "size", type: '"xs" | "sm" | "base" | "lg"', default: '"base"', text: "Text size" },
          { name: "tone", type: '"default" | "muted"', default: '"default"', text: "Text color" },
        ],
      },
    ],
  },
  {
    label: "Site pieces",
    entries: [
      {
        slug: "bento-card",
        name: "Bento card",
        text: "The pastel cards from the home page.",
        source: "components/home/about/BentoCard.astro",
        examples: [{ demo: "bento-card-tones", title: "Tones" }],
        props: [
          { name: "tone", type: '"blue" | "pink" | "green" | "yellow" | "brown" | "white" | "image"', text: "Background and text color" },
          { name: "clip", type: "boolean", default: "true", text: "Hide anything past the card's edges" },
        ],
      },
      {
        slug: "change",
        name: "Change",
        text: "Shows how a number moved compared with before.",
        source: "components/scrobbles/Change.astro",
        examples: [{ demo: "change-default", title: "Default" }],
        props: [
          { name: "value", type: "number", text: "The number now" },
          { name: "previous", type: "number", text: "The number before" },
          { name: "points", type: "boolean", default: "false", text: "Show the difference in points" },
          { name: "suffix", type: "string", default: '"vs. last week"', text: "Text after the change" },
        ],
      },
      {
        slug: "color-strip",
        name: "Color strip",
        text: "Swatches that swell under the mouse and copy their hex code on click.",
        source: "components/colophon/ColorStrip.astro",
        examples: [{ demo: "color-strip-default", title: "Default" }],
        props: [
          { name: "label", type: "string", text: "Name for screen readers" },
          { name: "swatches", type: "{ name, hex, use }[]", text: "The colors" },
        ],
      },
      {
        slug: "concert-ticket",
        name: "Concert ticket",
        text: "A paper ticket with a barcode made from the date and artist.",
        source: "components/concerts/ConcertTicket.astro",
        examples: [{ demo: "concert-ticket-default", title: "Default" }],
        props: [
          { name: "date", type: "string", text: "Date as YYYY-MM-DD" },
          { name: "artist", type: "string", text: "Shown when there is no logo" },
          { name: "number", type: "number", text: "Ticket number. Keep it unique on a page" },
          { name: "venue, city, caption", type: "string", text: "Optional details" },
          { name: "logo", type: "string | { light, dark }", text: "File in assets/concerts/logos" },
          { name: "approximate", type: "true", text: "Show only the month and year" },
        ],
      },
      {
        slug: "fact-polaroid",
        name: "Fact polaroid",
        text: "A taped polaroid with another print behind it.",
        source: "components/about/FactPolaroid.astro",
        examples: [{ demo: "fact-polaroid-default", title: "Default" }],
        props: [
          { name: "caption", type: "string", text: "Text under the photo" },
          { name: "rotate", type: "number", default: "-2", text: "Tilt in degrees" },
          { name: "tape", type: '"yellow" | "green"', default: '"yellow"', text: "Tape color" },
          { name: "accent", type: "boolean", default: "false", text: "Purple caption" },
          { name: "mono", type: "boolean", default: "false", text: "Smaller caption" },
        ],
      },
      {
        slug: "firfirey",
        name: "Firfirey",
        text: "A Nepali paper pinwheel. Hover to spin it, click to keep it spinning.",
        source: "components/about/Firfirey.astro",
        examples: [{ demo: "firfirey-default", title: "Default" }],
      },
      {
        slug: "flower-button",
        name: "Flower button",
        text: "A link that grows flowers on hover.",
        source: "components/home/featured-photo/FlowerButton.astro",
        examples: [{ demo: "flower-button-default", title: "Default" }],
        props: [
          { name: "text", type: "string", text: "Button label" },
          { name: "href", type: "string", text: "Where it goes" },
        ],
      },
      {
        slug: "list-row",
        name: "List row",
        text: "A post or project row, grouped by year.",
        source: "components/shared/ListRow.astro",
        examples: [{ demo: "list-row-default", title: "In a year group" }],
        props: [
          { name: "href, title, description", type: "string", text: "The link and its text" },
          { name: "date", type: "Date", text: "Used for sorting" },
          { name: "image", type: "ImageMetadata", text: "Thumbnail" },
          { name: "keywords", type: "string[]", default: "[]", text: "Extra words for search" },
          { name: "views", type: "number", text: "Used for sorting by views" },
        ],
      },
      {
        slug: "nepal-clock",
        name: "Nepal clock",
        text: "The time in Kathmandu, with the Bikram Sambat date.",
        source: "components/now/NepalClock.astro",
        examples: [{ demo: "nepal-clock-default", title: "Default" }],
      },
      {
        slug: "polaroid-gallery",
        name: "Polaroid gallery",
        text: "Overlapping polaroids that open in the photo viewer.",
        source: "components/photos/PolaroidGallery.astro",
        examples: [{ demo: "polaroid-gallery-default", title: "Default" }],
        props: [{ name: "items", type: "Polaroid[]", text: "Photos from data/about.ts" }],
      },
      {
        slug: "section-header",
        name: "Section header",
        text: "A section title with an optional link and intro.",
        source: "components/home/SectionHeader.astro",
        examples: [{ demo: "section-header-default", title: "Default" }],
        props: [
          { name: "title", type: "string", text: "Section title" },
          { name: "href", type: "string", text: "Address of the link on the right" },
          { name: "linkLabel", type: "string", text: "Text of that link" },
        ],
      },
      {
        slug: "stat-card",
        name: "Stat card",
        text: "A big number on a solid color, with a frog hiding behind it.",
        source: "components/dashboard/StatCard.astro",
        examples: [{ demo: "stat-card-default", title: "Default" }],
        props: [
          { name: "label", type: "string", text: "What the number is" },
          { name: "value", type: "string", text: "The number, with units if needed" },
          { name: "bgColor", type: "string", text: "Card color" },
          { name: "subtitle", type: "string", text: "Small line underneath" },
        ],
      },
      {
        slug: "sticky-note",
        name: "Sticky note",
        text: "A note to drag anywhere. It remembers its place, and a double-click puts it back.",
        source: "components/home/sticky-notes/StickyNote.astro",
        examples: [{ demo: "sticky-note-default", title: "Default" }],
        props: [
          { name: "id", type: "string", text: "Key its position is saved under" },
          { name: "background", type: "string", text: "Public path of the note image" },
          { name: "rotation", type: "number", default: "0", text: "Tilt in degrees" },
          { name: "label", type: "string", text: "Description for picture-only notes" },
        ],
      },
      {
        slug: "tool-item",
        name: "Tool item",
        text: "A tool with its icon and a short note, as on the uses page.",
        source: "components/uses/ToolItem.astro",
        examples: [{ demo: "tool-item-default", title: "Default" }],
        props: [
          { name: "name", type: "string", text: "Tool name. Also finds its icon" },
          { name: "note", type: "string", text: "What it is for" },
          { name: "url", type: "string", text: "Link to the tool" },
          { name: "tag", type: '"Primary" | "Secondary" | "Formerly" | "Made by me"', text: "Badge beside the name" },
        ],
      },
      {
        slug: "tools-dock",
        name: "Tools dock",
        text: "A small dock where icons grow and play a rising note.",
        source: "components/home/about/ToolsDock.astro",
        examples: [{ demo: "tools-dock-default", title: "Default" }],
      },
      {
        slug: "webring",
        name: "Webring",
        text: "Links to the previous and next sites in the IndieWeb ring.",
        source: "components/layout/Webring.astro",
        examples: [{ demo: "webring-default", title: "Default" }],
      },
    ],
  },
]

export const entries = groups.flatMap((group) => group.entries)
