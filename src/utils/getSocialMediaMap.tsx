import {
  Email,
  Instagram,
  Phone,
  WhatsApp,
  LocationOn,
} from "@mui/icons-material";
import { SocialMediaType, SocialMediaItem } from "@/types/globalTypes";
import { businessContact } from "@/businessContact";

export const getSocialMediaMap = (): Record<
  SocialMediaType,
  SocialMediaItem
> => ({
  whatsapp: {
    icon: <WhatsApp />,
    target: businessContact.whatsapp.href,
  },
  phone: {
    icon: <Phone />,
    target: businessContact.phone.target,
  },
  instagram: {
    icon: <Instagram />,
    target: businessContact.instagram.href,
  },
  email: {
    icon: <Email />,
    target: businessContact.email.text,
  },
  location: {
    icon: <LocationOn />,
    target: businessContact.location.href,
  },
});
