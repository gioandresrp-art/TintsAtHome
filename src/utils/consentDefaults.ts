/**
 * Google Consent Mode v2 defaults. Runs inline in <head> before GTM loads, so the defaults exist before any tag fires.
 * Analytics and advertising stay denied until the visitor chooses in the consent banner (src/components/consent.tsx).
 * The browser keeps only the choice itself, in localStorage. Plain ES5 on purpose.
 */
export const consentStorageKey = "tah-consent";
export const consentVersion = 1;

export const consentDefaultsScript = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',false);
try{var c=JSON.parse(localStorage.getItem('${consentStorageKey}')||'null');if(c&&c.v===${consentVersion}){var a=c.ads?'granted':'denied';
gtag('consent','update',{analytics_storage:c.analytics?'granted':'denied',ad_storage:a,ad_user_data:a,ad_personalization:a});}}catch(e){}`;
