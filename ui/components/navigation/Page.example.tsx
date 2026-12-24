import { Button } from "../primitives/Button";
import { Card } from "../primitives/Card";
import { Page } from "./Page";

export const examples: Record<string, () => JSX.Element> = {
  "One column": () => <Page title="Payments" says="Three wait for you today."><Card>Ada, 150</Card><Card>Ben, 90</Card></Page>,
  "With a side and an action": () => <Page title="Payments" says="Three wait for you today." actions={<Button>Add a payment</Button>} side={<Card>Paid this week: 12</Card>}><Card>Ada, 150</Card></Page>,
};
