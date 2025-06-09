import { ConnectionData } from "@/types/ConnectionData";
import { createContext } from "react";
import { defaultConnection } from "@/store/constants";

export const ConnectionContext = createContext<ConnectionData>(defaultConnection);

