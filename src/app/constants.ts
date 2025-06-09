import { ContainerConstants } from "@/types/ContainerConstants";

export const HeaderConstants: ContainerConstants = {
    title: "Homepage Navigator",
    items: [
        { title: 'Home', icon: null, content: "/" },
        { title: 'Services', icon: null, content: "/#services" },
        { title: 'About', icon: null, content: "/#about" },
        { title: 'Portfolio', icon: null, content: "/#portfolio" },
        { title: 'Skills', icon: null, content: "/#skills" }, 
        { title: 'Contact', icon: null, content: "/#contact" }
    ],
    id: ""
}

export const HeadshotConstants: ContainerConstants = {
    title: "",
    items: [],
    id: "home"
}

export const PortfolioConstants: ContainerConstants = {
    title: "",
    items: [],
    id: "portfolio"
}

export const SkillsConstants: ContainerConstants = {
    title: "My Skills",
    items: [
        { title: 'Github', icon: "/static/homepage/images/twitter-icon.png", content: "git add, git remote, etc." },
        { title: 'Web3', icon: "/static/homepage/images/twitter-icon.png", content: "connect, wallet, contracts" },
        { title: 'Solidity', icon: "/static/homepage/images/twitter-icon.png", content: "forge, test, deploy" },
    ],
    id: "skills"
}

export const ServicesConstants: ContainerConstants = {
    title: "",
    items: [],
    id: "services"
}

export const AboutConstants: ContainerConstants = {
    title: "",
    items: [],
    id: "about"
}

export const ContactConstants: ContainerConstants = {
    title: "Contact Section",
    items: [],
    id: "contact"
}

export const  FooterConstants: ContainerConstants = {
    title: "",
    items: [
        { title: "LinkedIn", content: "https://www.linkedin.com/in/rafaelmendoza64", icon: "/static/homepage/images/twitter-icon.png" },
        { title: "Github", content: "https://github.com/Bigbrotha12", icon: "/static/homepage/images/twitter-icon.png" },
        { title: "Twitter", content: "https://x.com/RafaelM27764900", icon: "/static/homepage/images/twitter-icon.png" },
    ],
    id: ""
}