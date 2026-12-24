import { Button, Card, CardHeader, Page, t } from "@house";

export const Start = () => (
  <Page title={t("start.title")} says={t("start.says")}>
    <Card>
      <CardHeader title={t("start.card")} />
      {t("start.why")}
    </Card>
    <Button onClick={() => window.location.assign("#list")}>{t("start.open")}</Button>
  </Page>
);
