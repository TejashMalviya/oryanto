import { ReactNode } from "react"
import { AppContextProvider } from "./AppContext.js"
import { ArenaContextProvider } from "./ArenaContext.tsx"
import { ChatContextProvider } from "./ChatContext.jsx"
import { CodeBuddyContextProvider } from "./CodeBuddyContext.js"
import { CopilotContextProvider } from "./CopilotContext.js"
import { FileContextProvider } from "./FileContext.jsx"
import { RunCodeContextProvider } from "./RunCodeContext.jsx"
import { SettingContextProvider } from "./SettingContext.jsx"
import { SocketProvider } from "./SocketContext.jsx"
import { ViewContextProvider } from "./ViewContext.js"

import { ProctorContextProvider } from "./ProctorContext.js"

function AppProvider({ children }: { children: ReactNode }) {
    return (
        <AppContextProvider>
            <SocketProvider>
                <ArenaContextProvider>
                    <SettingContextProvider>
                        <ViewContextProvider>
                            <FileContextProvider>
                                <CopilotContextProvider>
                                    <CodeBuddyContextProvider>
                                        <ProctorContextProvider>
                                            <RunCodeContextProvider>
                                                <ChatContextProvider>
                                                    {children}
                                                </ChatContextProvider>
                                            </RunCodeContextProvider>
                                        </ProctorContextProvider>
                                    </CodeBuddyContextProvider>
                                </CopilotContextProvider>
                            </FileContextProvider>
                        </ViewContextProvider>
                    </SettingContextProvider>
                </ArenaContextProvider>
            </SocketProvider>
        </AppContextProvider>
    )
}

export default AppProvider
