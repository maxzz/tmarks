import { type HTMLAttributes } from "react";
import { classNames, envBuildVersion, envModifiedDate } from "@/utils";
import { IconSunnyvale } from "@/ui/icons/normal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/ui/shadcn/tooltip";

/** The footer. The info is centered; `children` (for example the toolbar buttons) are shown at the right edge. */
export function Section3_Footer({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={classNames("px-2 h-12 text-xs text-foreground bg-background border-t border-border grid grid-cols-[1fr_auto_1fr] items-center", className)} {...rest}>

            <div className="col-start-2 flex items-center justify-center">
                <a className={urlClasses} href="https://github.com/maxzz" target="_blank" rel="noopener">
                    Created by Max Zakharzhevskiy
                </a>

                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <IconSunnyvale className="pt-1 size-8 hover:scale-150 transition-all origin-bottom duration-300" />
                        </TooltipTrigger>
                        <TooltipContent side="top">
                            <div className="flex flex-col gap-0.5">
                                <span>{envModifiedDate()}</span>
                                <span>Sunnyvale Produce</span>
                                <span>Version {envBuildVersion()}</span>
                            </div>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>

                <a className={urlClasses} href="https://github.com/maxzz/tm-template-shadcn-26" target="_blank" rel="noopener">
                    Open source code on GitHub
                </a>
            </div>

            {children && (
                <div className="col-start-3 justify-self-end flex items-center gap-2">
                    {children}
                </div>
            )}
        </div>
    );
}

const urlClasses = "\
origin-center \
underline-offset-2 \
hover:underline \
hover:text-primary-500 \
scale-y-50 \
hover:scale-y-125 \
transition-colors \
duration-1000 \
cursor-pointer";
