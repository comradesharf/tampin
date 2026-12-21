import * as BaseForm from "@/components/tampin/forms/base";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/tampin/ui/sheet";

export const {
  withForm,
  withFieldGroup,
  useTypedAppFormContext,
  useAppForm,
  extendForm,
} = BaseForm.extendForm({
  formComponents: {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
  },
});
