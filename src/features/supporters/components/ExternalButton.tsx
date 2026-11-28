import { Link, type Href } from "expo-router";

import Button from "@/components/ui/Button";

// React Native Web renders `href` as an anchor and reads `hrefAttrs` for its target and rel, but
// Link's `target` and `rel` do not reach a Pressable child, so they are handed over here. The
// types of a Pressable do not list `hrefAttrs`, hence the spread of a plain object.
const NEW_TAB: object = { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } };

// A link to another site, opened in a new tab so the page it was on (which may hold a manage link)
// stays where it is.
export default function ExternalButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href as Href} asChild>
      <Button variant="secondary" size="sm" label={label} {...NEW_TAB} />
    </Link>
  );
}
