export type Creator = {
  id: string
  name: string
  handle: string
  avatar: string
  tagline: string
  subscribers: number
  price: number
}

export type Post = {
  id: string
  creatorId: string
  text: string
  image: string
  date: string
  likes: number
  comments: number
}

// Catálogo de demonstração. Troque por dados do banco quando os criadores
// reais começarem a publicar.
export const CREATORS: Creator[] = [
  {
    id: "marina",
    name: "Marina Alves",
    handle: "marinaalves",
    avatar: "/images/home/creator-marina.png",
    tagline: "Treinos e rotina saudável",
    subscribers: 18420,
    price: 19.9,
  },
  {
    id: "camila",
    name: "Camila Rocha",
    handle: "camilarocha",
    avatar: "/images/home/creator-camila.png",
    tagline: "Roteiros e bastidores de viagem",
    subscribers: 12950,
    price: 14.9,
  },
  {
    id: "julia",
    name: "Júlia Mendes",
    handle: "juliamendes",
    avatar: "/images/home/creator-julia.png",
    tagline: "Receitas caseiras passo a passo",
    subscribers: 9780,
    price: 12.9,
  },
  {
    id: "bianca",
    name: "Bianca Torres",
    handle: "biancatorres",
    avatar: "/images/home/creator-bianca.png",
    tagline: "Aulas de aquarela e processo criativo",
    subscribers: 7310,
    price: 16.9,
  },
]

export const POSTS: Post[] = [
  {
    id: "p1",
    creatorId: "bianca",
    text: "Nova aula de aquarela liberada para assinantes: como misturar cores quentes sem perder a transparência do papel. Já deixei a paleta completa na descrição.",
    image: "/images/home/post-art.png",
    date: "Há 2 horas",
    likes: 342,
    comments: 28,
  },
  {
    id: "p2",
    creatorId: "camila",
    text: "Nascer do sol no mirante que ninguém conhece. Subi às 4h da manhã e valeu cada degrau. O roteiro completo com horários e custos está no próximo post.",
    image: "/images/home/post-travel.png",
    date: "Há 5 horas",
    likes: 521,
    comments: 47,
  },
  {
    id: "p3",
    creatorId: "julia",
    text: "Brigadeiro cremoso de panela, receita que nunca desanda. Vídeo completo e lista de ingredientes para quem assina o plano.",
    image: "/images/home/post-food.png",
    date: "Ontem",
    likes: 288,
    comments: 19,
  },
]

export function getCreator(id: string) {
  return CREATORS.find((creator) => creator.id === id)
}

export function formatCount(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(".", ",")} mil`
  }
  return String(value)
}

export function formatPrice(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}
