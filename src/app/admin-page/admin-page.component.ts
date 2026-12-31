import { Component, OnInit, ViewChild } from "@angular/core"
import { MatSnackBar } from "@angular/material"
import { Router } from "@angular/router"

import { AuthenticationService, TokenUserInfo } from "../authentication.service"
import { SpeedrunEvent, SpeedrunEventService } from "../speedrun-event.service"
import { User } from "../user"
import { UserService } from "../user.service"

@Component({
    selector: "app-admin-page",
    templateUrl: "./admin-page.component.html",
    styleUrls: ["./admin-page.component.scss"],
    providers: [UserService],
})
export class AdminPageComponent implements OnInit {
    lockIcon: "lock_open" | "lock" = "lock_open"
    userList: User[] = []
    attendees: User[] = []
    user?: TokenUserInfo
    speedrunEvent: SpeedrunEvent = {
        name: "",
        shortname: "",
        cause: {
            name: "",
            url: "",
        },
        active: false,
        state: "pre",
    } as SpeedrunEvent
    adminControlsEnabled: boolean = false
    stateOptions = ["pre", "live", "post"]
    dateGroups = [
        {
            key: "event",
            label: "Event",
            fields: [
                { key: "start", label: "Start" },
                { key: "end", label: "End" },
            ],
        },
        {
            key: "games",
            label: "Games",
            fields: [
                { key: "submissionsOpen", label: "Submissions open" },
                { key: "submissionsClose", label: "Submissions close" },
                { key: "listRelease", label: "Games list release" },
                { key: "scheduleRelease", label: "Schedule release" },
            ],
        },
        {
            key: "registration",
            label: "Registration",
            fields: [
                { key: "open", label: "Open" },
                { key: "close", label: "Close" },
                { key: "refundDeadline", label: "Refund deadline" },
            ],
        },
        {
            key: "prizes",
            label: "Prizes",
            fields: [
                { key: "submissionsOpen", label: "Submissions open" },
                { key: "submissionsClose", label: "Submissions close" },
            ],
        },
        {
            key: "volunteers",
            label: "Volunteers",
            fields: [
                { key: "applicationsOpen", label: "Applications open" },
                { key: "applicationsClose", label: "Applications close" },
                { key: "scheduleRelease", label: "Schedule release" },
            ],
        },
        {
            key: "misc",
            label: "Miscellaneous",
            fields: [
                { key: "covidPolicy", label: "COVID Policy" },
                { key: "eventMerchOpen", label: "Event merch open" },
                { key: "eventMerchClose", label: "Event merch close" },
            ],
        },
    ]
    @ViewChild("form") form: any

    constructor(
        private auth: AuthenticationService,
        private snackBar: MatSnackBar,
        private speedrunEventService: SpeedrunEventService,
        private userService: UserService,
        private router: Router,
    ) {}

    ngOnInit() {
        this.user = this.auth.getUserInfo()
        if (
            !this.user ||
            !this.user.roles ||
            (!this.user.roles.includes("safety") &&
                !this.user.roles.includes("admin"))
        ) {
            this.router.navigate(["login"])
        }

        this.getUsers()

        this.speedrunEventService
            .getCurrentSpeedrunEvent()
            .subscribe((srEvent: SpeedrunEvent) => {
                this.speedrunEvent = srEvent
            })
    }

    getUsers() {
        this.userService.getUsers({ limit: 100000 }).subscribe(
            (users: User[]) => {
                this.userList = users
                this.attendees = this.userList.filter((u) =>
                    u.roles.includes("attendee"),
                )
            },
            (err: any) => {
                if (err.status === 401) {
                    this.router.navigate(["login"])
                } else {
                    console.error(err.message)
                }
            },
        )
    }

    toggleAdminControls() {
        this.adminControlsEnabled = !this.adminControlsEnabled
        this.lockIcon = this.adminControlsEnabled ? "lock" : "lock_open"
    }

    updateSpeedrunEvent<K extends keyof SpeedrunEvent>(
        propertyName: K,
        propertyValue: SpeedrunEvent[K],
        readableName: string,
        readableValue: string,
    ) {
        this.speedrunEvent[propertyName] = propertyValue
        this.speedrunEventService
            .editSpeedrunEvent(this.speedrunEvent)
            .subscribe(
                (srEvent: SpeedrunEvent) => {
                    this.snackBar.open(
                        `${readableName} set to "${readableValue}" successfully!`,
                        "",
                        {
                            duration: 5000,
                            panelClass: ["snack-success", "no-action"],
                        },
                    )
                    this.speedrunEvent = srEvent
                },
                (err: any) => {
                    this.snackBar.open(
                        `Failed to update ${readableName}!`,
                        "",
                        {
                            duration: 5000,
                            panelClass: ["snack-warn", "no-action"],
                        },
                    )
                    console.error("FAILED TO UPDATE SPEEDRUN EVENT")
                },
            )
    }

    updateState(property: string, value: any) {
        switch (property) {
            case "gameSubmissions":
                this.updateSpeedrunEvent(
                    "areGameSubmissionsOpen",
                    value,
                    "Game submissions",
                    value ? "open" : "closed",
                )
                break
            case "gamesList":
                this.updateSpeedrunEvent(
                    "isGamesListPublic",
                    value,
                    "Games list & schedule",
                    value ? "public" : "private",
                )
                break
            case "registration":
                this.updateSpeedrunEvent(
                    "isRegistrationOpen",
                    value,
                    "Registration",
                    value ? "open" : "closed",
                )
                break
            case "volunteerSubmissions":
                this.updateSpeedrunEvent(
                    "areVolunteerSubmissionsOpen",
                    value,
                    "Volunteer submissions",
                    value ? "open" : "closed",
                )
                break
            case "prizeSubmissions":
                this.updateSpeedrunEvent(
                    "arePrizeSubmissionsOpen",
                    value,
                    "Prize submissions",
                    value ? "open" : "closed",
                )
                break
            case "eventState":
                this.updateSpeedrunEvent("state", value, "Event state", value)
                break
            default:
                console.error("unrecognized state change!")
        }
    }

    getDateInputValue(group: string, field: string): string {
        const dates: any = this.speedrunEvent.dates
        const value = dates && dates[group] && dates[group][field]
        const date = new Date(value || "")
        if (isNaN(date.getTime())) return ""

        const pad = (num: number, length = 2) =>
            String(num).padStart(length, "0")
        const day = [
            pad(date.getFullYear(), 4),
            pad(date.getMonth() + 1),
            pad(date.getDate()),
        ].join("-")
        const time = [pad(date.getHours()), pad(date.getMinutes())]
        if (date.getSeconds()) time.push(pad(date.getSeconds()))
        return `${day}T${time.join(":")}`
    }

    setDate(group: string, field: string, value: string) {
        const dates: any = this.speedrunEvent.dates || {}
        dates[group] = dates[group] || {}
        dates[group][field] = value ? new Date(value).toISOString() : ""
        this.speedrunEvent.dates = dates
    }

    submitForm() {
        this.speedrunEventService
            .editSpeedrunEvent(this.speedrunEvent)
            .subscribe(
                (srEvent: SpeedrunEvent) => {
                    this.snackBar.open(`Event info updated successfully!`, "", {
                        duration: 5000,
                        panelClass: ["snack-success", "no-action"],
                    })
                    this.speedrunEvent = srEvent
                },
                (err: any) => {
                    this.snackBar.open(`Failed to update event info!`, "", {
                        duration: 5000,
                        panelClass: ["snack-warn", "no-action"],
                    })
                    console.error("FAILED TO UPDATE SPEEDRUN EVENT")
                },
            )
    }

    async onUserClick(user: User) {
        // The version of TypeScript we use does not have clipboard as part of the Navigator interface, so we have to cast it
        try {
            await (window.navigator as any).clipboard.writeText(user.email)
            this.snackBar.open(`Copied email to clipboard!`, "", {
                duration: 2000,
                panelClass: ["snack-success", "no-action"],
            })
        } catch (e) {}
    }
}
