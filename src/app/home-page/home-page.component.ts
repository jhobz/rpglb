import { Component, OnInit } from "@angular/core"
import { ActivatedRoute } from "@angular/router"

import { SpeedrunEvent } from "../speedrun-event.service"

@Component({
    selector: "app-home-page",
    templateUrl: "./home-page.component.html",
})
export class HomePageComponent implements OnInit {
    speedrunEvent?: SpeedrunEvent

    constructor(private route: ActivatedRoute) {}

    ngOnInit() {
        this.speedrunEvent = this.route.snapshot.data.speedrunEvent
    }
}
