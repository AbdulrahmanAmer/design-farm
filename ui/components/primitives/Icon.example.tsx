import { Icon, icons, type IconName } from "./Icon";

export const examples: Record<string, () => JSX.Element> = {
  "Every icon": () => (
    <>
      {(Object.keys(icons) as IconName[]).map((name) => (
        <Icon key={name} name={name} size={22} label={name} />
      ))}
    </>
  ),
  "Sizes, stroke and filled": () => (
    <>
      <Icon name="bell" size={14} strokeWidth={2} />
      <Icon name="bell" />
      <Icon name="bell" size={32} strokeWidth={1.25} />
      <Icon name="bell" size={32} filled />
    </>
  ),
};
