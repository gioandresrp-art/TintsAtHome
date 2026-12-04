import { CustomButtonProps } from "@/types/globalTypes";
import { FormattedMessage } from "react-intl";

export const CustomButton = ({
  id,
  type,
  classes,
  onClick,
  icon,
  ariaLabel,
  disabled = false,
}: CustomButtonProps) => {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`${classes}  bg-[#E52323] hover:bg-[#B30000] text-white py-2 px-4 rounded-md transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95 `}
      onClick={onClick}>
      {icon ? icon : <FormattedMessage id={id!} />}
    </button>
  );
};
