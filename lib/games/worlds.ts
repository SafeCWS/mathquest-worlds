/** The approved screens call the cat world 'cat'. Saves have always said 'lovelycat', and keep doing so. */
export const savedWorldId = (id: string): string => (id === 'cat' ? 'lovelycat' : id)
export const screenWorldId = (id: string): string => (id === 'lovelycat' ? 'cat' : id)
