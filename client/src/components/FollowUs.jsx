import { useTranslation } from "react-i18next";

// Add your official social profile URLs here later.
const socialProfiles = [
  {
    name: "Instagram",
    platform: "instagram",
    url: "",
  },
  {
    name: "Facebook",
    platform: "facebook",
    url: "",
  },
  {
    name: "TikTok",
    platform: "tiktok",
    url: "",
  },
];

function SocialIcon({ platform }) {
  if (platform === "instagram") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="20" height="20" rx="6" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (platform === "facebook") {
    return (
      <svg
        width="30"
        height="30"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M13.6 22v-9h3l.45-3.5H13.6V7.3c0-1 .3-1.7 1.8-1.7h1.9V2.5c-.3-.05-1.4-.15-2.7-.15-2.8 0-4.7 1.7-4.7 4.8V9.5H7V13h2.9v9h3.7Z" />
      </svg>
    );
  }

  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M16.8 2c.3 2.4 1.8 3.9 4.2 4.1v3.6c-1.7 0-3.4-.5-4.8-1.5v6.8c0 4-3.2 7.2-7.2 7.2S1.8 19 1.8 15s3.2-7.2 7.2-7.2c.4 0 .8 0 1.2.1v3.8c-.4-.1-.8-.2-1.2-.2-1.9 0-3.5 1.6-3.5 3.5s1.6 3.5 3.5 3.5 3.5-1.6 3.5-3.5V2h4.3Z" />
    </svg>
  );
}

export default function FollowUs() {
  const { i18n } = useTranslation();

  const isArabic = i18n.language?.startsWith("ar");

  return (
    <section
      aria-labelledby="follow-us-heading"
      style={{
        width: "calc(100% - 32px)",
        maxWidth: "1100px",
        margin: "40px auto 56px",
        padding: "36px 20px",
        background: "#f8fafc",
        border: "1px solid #e5e7eb",
        borderRadius: "18px",
        textAlign: "center",
        boxSizing: "border-box",
      }}
    >
      <h2
        id="follow-us-heading"
        style={{
          fontSize: "clamp(24px, 4vw, 32px)",
          margin: "0 0 10px",
          color: "#111827",
        }}
      >
        {isArabic ? "تابعونا على مواقع التواصل" : "Follow Us"}
      </h2>

      <p
        style={{
          color: "#6b7280",
          margin: "0 0 28px",
          lineHeight: 1.6,
        }}
      >
        {isArabic
          ? "تابعوا آخر المنتجات والعروض والتحديثات."
          : "Stay connected for new arrivals, offers, and updates."}
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        {socialProfiles.map((profile) => {
          const Element = profile.url ? "a" : "div";

          return (
            <Element
              key={profile.platform}
              {...(profile.url
                ? {
                    href: profile.url,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    "aria-label": `Visit QatarStore on ${profile.name}`,
                  }
                : {})}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                width: "150px",
                minHeight: "115px",
                padding: "18px",
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                color: "#111827",
                textDecoration: "none",
                boxSizing: "border-box",
              }}
            >
              <SocialIcon platform={profile.platform} />

              <strong>{profile.name}</strong>

              {!profile.url && (
                <span
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                  }}
                >
                  {isArabic ? "قريباً" : "Coming soon"}
                </span>
              )}
            </Element>
          );
        })}
      </div>
    </section>
  );
}