import { Button } from "../primitives/Button";
import { SearchInput } from "../primitives/Inputs";
import { TopBar } from "./Navigation";

export const examples: Record<string, () => JSX.Element> = {
  "Capsule": () => (
    <div style={{ width: 560 }}>
      <TopBar variant="capsule" start={<strong>Home router</strong>} end={<Button variant="ghost" leadingIcon="logout">Sign out</Button>} />
    </div>
  ),
  "Plain with a centre slot": () => (
    <div style={{ width: 560 }}>
      <TopBar variant="plain" start={<strong>Home router</strong>} center={<SearchInput />} end={<Button variant="ghost" leadingIcon="logout">Sign out</Button>} />
    </div>
  ),
};
