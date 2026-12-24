import helmet from "helmet";

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'"],
      connectSrc: ["'self'"], // for both fetch and xmlhttpreques (and other means of outgoing requests)
      formAction: ["'self'"],
      baseUri: ["'none'"], // completely disable the <base> tag
      frameAncestors: ["'none'"],
    },
  },
  xFrameOptions: { action: "deny" }, // for older browsers
  referrerPolicy: { policy: "no-referrer" },
});
