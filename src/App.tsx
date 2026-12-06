import AppRouter from "@/routes/AppRouter.tsx";
import OfflineOverlay from "@/components/OfflineOverlay.tsx";
import {useUmamiIdentify} from "@/hooks/useUmamiIdentify.ts";


function App()  {

    useUmamiIdentify()
    return (
      <>
          <OfflineOverlay />
          <AppRouter />
      </>
  )
}

export default App;