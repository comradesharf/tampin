import * as BaseForm from "@/components/tampin/forms/base";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/tampin/ui/drawer";

export const {
  withForm,
  withFieldGroup,
  useTypedAppFormContext,
  useAppForm,
  extendForm,
} = BaseForm.extendForm({
  formComponents: {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerOverlay,
    DrawerSwipeHandle,
    DrawerTitle,
    DrawerTrigger,
  },
});
