export const topics = ["AI", "C", "Career", "Dashboard", "Design", "JavaScript", "Nepal", "Next.js", "React", "Self-hosting", "Story"] as const

export type Topic = (typeof topics)[number]
