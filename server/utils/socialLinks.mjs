const whatsapp = "https://wa.me/97471437270";
const networks = ["whatsapp","instagram","facebook","tiktok","snapchat"];
export const defaults = () => networks.map(platform => ({
  platform, url:platform === "whatsapp" ? whatsapp : "", enabled:true
}));
export const published = rows => rows.filter(row => row.enabled && row.url);

export function validate(rows) {
  const remaining = new Set(networks);
  if (!Array.isArray(rows) || rows.length !== remaining.size) throw Error("Expected five platforms.");
  return rows.map(row => {
    if (!row || !remaining.delete(row.platform) || typeof row.enabled !== "boolean" ||
        typeof row.url !== "string" || row.url.length > 500) throw Error("Invalid platform settings.");
    const {platform,enabled} = row;
    let url = row.url.trim();
    if (platform === "whatsapp") url = whatsapp;
    else if (url) {
      const link = URL.canParse(url) ? new URL(url) : null;
      const host = platform + ".com";
      if (!link || link.protocol !== "https:" || link.username || link.password || link.port ||
          ![host,"www."+host].includes(link.hostname) || link.pathname === "/") {
        throw Error("Enter an HTTPS profile link on " + host + " or leave it blank.");
      }
      url = link.href;
    }
    return {platform,enabled,url};
  });
}
