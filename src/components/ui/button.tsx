import * as React from "react"
import { cn } from "@/lib/utils"
import "./button.css"

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
    size?: "default" | "sm" | "lg" | "icon"
    asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = "default", size = "default", ...props }, ref) => {

        // Logic manual pengganti CVA
        const baseClass = "btn"
        const variantClass = `btn-${variant}`
        const sizeClass = size === "default" ? "btn-default-size" : `btn-${size}`

        return (
            <button
                className={cn(baseClass, variantClass, sizeClass, className)}
                ref={ref}
                {...props}
            />
        )
    }
)
Button.displayName = "Button"

export { Button }