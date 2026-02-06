import { cn } from "@/lib/utils";

interface DiscordEmbedProps {
  title?: string | null;
  description?: string | null;
  color?: string | null; // Hex color
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  footerText?: string | null;
  footerIcon?: string | null;
  className?: string;
}

export function DiscordEmbed({
  title,
  description,
  color,
  imageUrl,
  thumbnailUrl,
  footerText,
  footerIcon,
  className
}: DiscordEmbedProps) {
  const borderColor = color || "#5865F2";

  return (
    <div className={cn("flex max-w-[500px]", className)}>
      <div 
        className="w-1 rounded-l-[4px] shrink-0" 
        style={{ backgroundColor: borderColor }} 
      />
      <div className="bg-[#2B2D31] rounded-r-[4px] p-4 flex flex-col gap-4 grow min-w-0 shadow-md">
        <div className="flex gap-4">
          <div className="flex flex-col gap-2 grow min-w-0">
            {title && (
              <h3 className="text-white font-semibold text-base leading-snug break-words">
                {title}
              </h3>
            )}
            
            {description && (
              <div className="text-[#DBDEE1] text-sm whitespace-pre-wrap break-words font-normal">
                {description}
              </div>
            )}
          </div>

          {thumbnailUrl && (
            <div className="shrink-0">
              <img 
                src={thumbnailUrl} 
                alt="Thumbnail" 
                className="w-20 h-20 rounded-[4px] object-cover bg-[#1E1F22]"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
          )}
        </div>

        {imageUrl && (
          <div className="w-full">
            <img 
              src={imageUrl} 
              alt="Embed Content" 
              className="w-full rounded-[4px] object-cover max-h-[300px] bg-[#1E1F22]"
              onError={(e) => (e.currentTarget.style.display = 'none')}
            />
          </div>
        )}

        {footerText && (
          <div className="flex items-center gap-2 text-xs text-[#949BA4]">
            {footerIcon && (
              <img 
                src={footerIcon} 
                alt="" 
                className="w-5 h-5 rounded-full object-cover"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            )}
            <span>{footerText}</span>
          </div>
        )}
      </div>
    </div>
  );
}
