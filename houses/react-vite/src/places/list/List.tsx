import { Badge, Button, Card, CardHeader, Page, t } from "@house";

export const List = () => (
  <Page title={t("list.title")} says={t("list.says")}>
    <Card><CardHeader title={t("list.first")} actions={<Badge tone="success">{t("list.ready")}</Badge>} /></Card>
    <Card><CardHeader title={t("list.second")} /></Card>
    <Button variant="soft" onClick={() => window.location.assign("#start")}>{t("list.back")}</Button>
  </Page>
);
