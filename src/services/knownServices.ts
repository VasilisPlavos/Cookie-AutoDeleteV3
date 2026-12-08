/**
 * Copyright (c) 2026 Vasilis Plavos
 * Licensed under MIT (https://github.com/Cookie-AutoDelete/Cookie-AutoDelete/blob/3.X.X-Branch/LICENSE)
 */

export type KnownService = Readonly<{ label: string; domains: string[] }>;

const single = (domain: string): KnownService => ({
  label: domain,
  domains: [domain],
});

export const KNOWN_SERVICES: ReadonlyArray<KnownService> = [
  { label: 'Google', domains: ['google.com', 'youtube.com'] },
  {
    label: 'Microsoft',
    domains: [
      'microsoft.com',
      'live.com',
      'microsoftonline.com',
      'office.com',
    ],
  },
  { label: 'Apple', domains: ['apple.com', 'icloud.com'] },
  { label: 'Claude', domains: ['claude.ai', 'anthropic.com'] },
  { label: 'ChatGPT', domains: ['chatgpt.com', 'openai.com'] },
  { label: 'X', domains: ['x.com', 'twitter.com'] },
  { label: 'Amazon', domains: ['amazon.com', 'amazon.de'] },
  ...[
    'github.com',
    'gitlab.com',
    'discord.com',
    'facebook.com',
    'instagram.com',
    'reddit.com',
    'linkedin.com',
    'whatsapp.com',
    'telegram.org',
    'slack.com',
    'zoom.us',
    'notion.so',
    'dropbox.com',
    'paypal.com',
    'netflix.com',
    'spotify.com',
    'twitch.tv',
    'steampowered.com',
    'gov.gr',
    'nbg.gr',
    'piraeusbank.gr',
    'alpha.gr',
    'eurobank.gr',
  ].map(single),
];
