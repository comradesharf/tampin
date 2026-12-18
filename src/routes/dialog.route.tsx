import {createFileRoute, Link} from "@tanstack/react-router";
import {Button} from "@/components/ui/button";

export const Route = createFileRoute("/dialog")({
    component: RouteComponent,
});


function RouteComponent() {
    return <div>
        <Button render={<Link to="/" />}/>
    </div>
}