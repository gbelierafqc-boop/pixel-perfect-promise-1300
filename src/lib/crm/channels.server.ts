// Provider implementations must remain server-only. Manual history is the only
// enabled mode until official credentials, permissions and costs are approved.
export type Channel = "email" | "instagram" | "whatsapp";
export type OfficialMessage = {
  externalId: string;
  contact: string;
  direction: "sent" | "received";
  content: string;
  occurredAt: string;
};
export interface OfficialChannelAdapter {
  readonly channel: Channel;
  verifyWebhook(request: Request): Promise<boolean>;
  receive(request: Request): Promise<OfficialMessage[]>;
  send(message: { recipient: string; content: string }): Promise<{ externalId: string }>;
}
export const configuredChannels: readonly Channel[] = [];
