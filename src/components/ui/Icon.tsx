import Svg, { Circle, Path } from "react-native-svg";

export type IconName =
  | "arrowRight"
  | "chevronDown"
  | "chevronLeft"
  | "chevronRight"
  | "chevronUp"
  | "check"
  | "clock"
  | "copy"
  | "download"
  | "external"
  | "document"
  | "search"
  | "share";

type Props = {
  name: IconName;
  color: string;
  size?: number;
  strokeWidth?: number;
};

function Glyph({ name }: { name: IconName }) {
  switch (name) {
    case "arrowRight":
      return <Path d="M5 12h14m-6-6 6 6-6 6" />;
    case "chevronDown":
      return <Path d="m6 9 6 6 6-6" />;
    case "chevronUp":
      return <Path d="m6 15 6-6 6 6" />;
    case "external":
      return <Path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />;
    case "chevronLeft":
      return <Path d="m15 6-6 6 6 6" />;
    case "chevronRight":
      return <Path d="m9 6 6 6-6 6" />;
    case "check":
      return <Path d="m5 12 5 5 9-10" />;
    case "clock":
      return (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Path d="M12 7v5l3 2" />
        </>
      );
    case "copy":
      return (
        <>
          <Path d="M9 9h10v10H9z" />
          <Path d="M5 15V5h10" />
        </>
      );
    case "download":
      return <Path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />;
    case "document":
      return <Path d="M7 3h7l5 5v13H7zM14 3v5h5" />;
    case "search":
      return (
        <>
          <Circle cx={11} cy={11} r={7} />
          <Path d="m20 20-4-4" />
        </>
      );
    case "share":
      return (
        <>
          <Circle cx={18} cy={5} r={3} />
          <Circle cx={6} cy={12} r={3} />
          <Circle cx={18} cy={19} r={3} />
          <Path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </>
      );
  }
}

export default function Icon({ name, color, size = 20, strokeWidth = 2 }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <Glyph name={name} />
    </Svg>
  );
}
