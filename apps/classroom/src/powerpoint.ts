// The big screen as a PowerPoint content add-in: a box on a slide that shows the live game.
//
// Microsoft's own Web Viewer, which used to do this for any page, was retired in December 2024, so
// this is ours, for this one page. It is the add-in only (XML) manifest because that is the kind that
// can be added by hand in PowerPoint on the web, on a Mac and on Windows, and by a school's admin.
// Each site has its own id, so the test add-in and the real one can sit side by side.

const IDS: Record<string, string> = { 'fortressofmuslim.org': '5d0a3c0e-6a57-4f7e-9a53-3c1b7f7f2a10' };
const TEST_ID = 'b7e1f0b2-20c5-4c57-8a0c-8f6de6c5a911';

export function manifestFor(origin: string): string {
  const host = new URL(origin).hostname;
  const test = !(host in IDS);
  const name = test ? 'Halaqa classroom quiz (test)' : 'Halaqa classroom quiz';
  return `<?xml version="1.0" encoding="UTF-8"?>
<OfficeApp xmlns="http://schemas.microsoft.com/office/appforoffice/1.1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="ContentApp">
  <Id>${IDS[host] ?? TEST_ID}</Id>
  <Version>1.0.0.0</Version>
  <ProviderName>Fortress of Muslim</ProviderName>
  <DefaultLocale>en-US</DefaultLocale>
  <DisplayName DefaultValue="${name}"/>
  <Description DefaultValue="Shows a live classroom quiz on a slide: the code to join, the question, answers coming in and the leaders."/>
  <IconUrl DefaultValue="${origin}/icons/favicon-32.png"/>
  <HighResolutionIconUrl DefaultValue="${origin}/icons/icon-192.png"/>
  <SupportUrl DefaultValue="${origin}/class/teach"/>
  <Hosts>
    <Host Name="Presentation"/>
  </Hosts>
  <DefaultSettings>
    <SourceLocation DefaultValue="${origin}/class/powerpoint"/>
    <RequestedWidth>900</RequestedWidth>
    <RequestedHeight>506</RequestedHeight>
  </DefaultSettings>
  <Permissions>ReadWriteDocument</Permissions>
</OfficeApp>
`;
}

export const powerpointManifest = (origin: string) => new Response(manifestFor(origin), {
  headers: {
    'content-type': 'application/xml; charset=utf-8',
    'content-disposition': 'attachment; filename="halaqa-powerpoint.xml"',
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
  },
});
