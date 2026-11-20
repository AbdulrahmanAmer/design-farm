import { Greeting, WorkspaceTokens } from "./Hero";

export const examples: Record<string, () => JSX.Element> = {
  "With workspace tokens": () => (
    <div style={{ width: 720 }}>
      <Greeting
        name="James"
        question="What are your plans for today?"
        description="This platform is designed to revolutionize the way you organize and access your notes"
        adornment={<WorkspaceTokens />}
      />
    </div>
  ),
};
