const supabaseUrl = "https://huylrrogzvynamyfyvaf.supabase.co/functions/v1/"
const supabaseApiKey = "sb_publishable_AKQxiJ0muIg6Y3htF9D1gg_wyU1pYbV"

function goToPathWithPrev(path) {
    const url = new URL(path, location.origin)
    url.searchParams.set("prev", location.pathname)
    location.href = url.toString()
}

function goToPrevPage() {
    const params = new URLSearchParams(location.search)
    const prev = params.get("prev")
    location.href = location.origin + (prev ? prev : "")
}

let accountPopupVisible = false
let errorHideTimeout = null

function clearEdgeError() {
    if (errorHideTimeout) {
        clearTimeout(errorHideTimeout)
        errorHideTimeout = null
    }
    if (edgeErrorLog) {
        edgeErrorLog.textContent = ""
        edgeErrorLog.classList.add("hidden")
    }
}

function showEdgeError(fnName, message) {
    const text = `Errore: ${message}`
    console.error(`[${fnName}] ${message}`)
    if (!edgeErrorLog) return

    if (errorHideTimeout) {
        clearTimeout(errorHideTimeout)
        errorHideTimeout = null
    }

    edgeErrorLog.textContent = text
    edgeErrorLog.classList.remove("hidden")
    edgeErrorLog.style.animation = "none"
    void edgeErrorLog.offsetWidth
    edgeErrorLog.style.animation = ""

    errorHideTimeout = setTimeout(() => {
        clearEdgeError()
    }, 5000)
}

var token = null

async function edgeFunction(name, method, body, enableToken = true) {
    const options = {
        method,
        cache: "no-store",
        headers: {
            apikey: supabaseApiKey,
            ...(body !== undefined && { "Content-Type": "application/json" }),
            ...(enableToken && { token })
        }
    }
    if (body !== undefined && method !== "GET" && method !== "HEAD") {
        options.body = JSON.stringify(body)
    }

    try {
        const response = await fetch(supabaseUrl + name, options)
        const rawText = await response.text()

        let parsed = null
        if (rawText) {
            try {
                parsed = JSON.parse(rawText)
            } catch {
                parsed = null
            }
        }

        const is2xx = response.status >= 200 && response.status < 300
        if (is2xx) {
            clearEdgeError()
            return parsed ?? rawText
        }

        const bodyError =
            parsed && typeof parsed === "object"
                ? (parsed.error || parsed.message || parsed.msg || null)
                : (rawText.trim() || null)

        const errMsg =
            bodyError || `HTTP ${response.status} ${response.statusText}`

        showEdgeError(name, errMsg)
        if (parsed && typeof parsed === "object") {
            return { ...parsed, error: parsed.error || errMsg }
        }
        return { error: errMsg }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        showEdgeError(name, message)
        return { error: message }
    }
}
function checkAccountPopup() {
    if (!accountPopup) return

    if (accountPopupVisible === true) {
        accountPopup.classList.remove("popup-showing")
        accountPopup.classList.add("popup-hiding")
        accountPopupVisible = null
        accountPopup.blur()
        setTimeout(() => {
            accountPopup.classList.remove("popup-hiding")
            accountPopup.classList.toggle("hidden", true)
            accountPopupVisible = false
        }, 200)
    } else if (accountPopupVisible === false) {
        accountPopup.classList.remove("popup-hiding")
        accountPopup.classList.toggle("hidden", false)
        accountPopup.classList.add("popup-showing")
        accountPopupVisible = null
        setTimeout(() => {
            accountPopup.classList.remove("popup-showing")
            accountPopup.focus()
            accountPopupVisible = true
        }, 200)
    }
}


function scrollIntoViewWithOffset(element, topOffset = 0, leftOffset = topOffset) {
    const rect = element.getBoundingClientRect();

    window.scrollTo({
        behavior: 'smooth',
        top: rect.top + window.scrollY - topOffset,
        left: rect.left + window.scrollX - leftOffset,
    });
}

var accountButton
var accountPopup
var accountDisplayName
var accountDisplayNameEdit
var accountUsername
var accountEditNameButton
var editIcon
var editIconOk
var logOut
var accountSquadraLabel
var accountSquadraLink
var edgeErrorLog

addEventListener("DOMContentLoaded", () => {
    accountButton = document.getElementById("account-button")
    accountPopup = document.getElementById("account-popup")
    accountDisplayName = document.getElementById("account-displayname")
    accountDisplayNameEdit = document.getElementById("account-displayname-edit")
    accountUsername = document.getElementById("account-username")
    accountEditNameButton = document.getElementById("account-edit-name-button")
    editIcon = document.getElementById("edit-icon")
    editIconOk = document.getElementById("edit-icon-ok")
    logOut = document.getElementById("log-out")
    accountSquadraLabel = document.getElementById("account-squadra-label")
    accountSquadraLink = document.getElementById("account-squadra-link")
    edgeErrorLog = document.getElementById("edge-error-log")

    accountPopup.classList.toggle("hidden", true)

    accountPopup.addEventListener("focusout", (e) => {
        if (!accountPopup.contains(e.relatedTarget)) checkAccountPopup()
    })

    accountDisplayNameEdit.classList.toggle("hidden", accountDisplayNameEdit)

    if (accountButton) {
        accountButton.addEventListener("click", checkAccountPopup)
    }

    let accountNameEditing = false

    accountDisplayNameEdit.addEventListener("input", () => {
        accountDisplayNameEdit.classList.toggle("error", accountDisplayNameEdit.value.length < 4)

    })

    accountEditNameButton.addEventListener("click", async () => {
        if (accountNameEditing) {
            if (accountDisplayNameEdit.value.length < 4) {
                showEdgeError("-body-editdisplayname", "Il nome deve essere tra 4 e 20 caratteri")
                accountDisplayNameEdit.classList.toggle("error", true)
                return
            }

            if (accountDisplayNameEdit.value !== accountDisplayName.innerText) {

                var result = await edgeFunction("update-displayname", "PUT", {
                    newDisplayName: accountDisplayNameEdit.value
                })

                if (result.error) {
                    accountDisplayNameEdit.classList.toggle("error", true)
                    return
                }
            }

            accountDisplayName.classList = ""
            accountDisplayNameEdit.classList.toggle("hidden", true)
            accountDisplayName.innerText = accountDisplayNameEdit.value
            editIconOk.classList = "svg-icon hidden"
            editIcon.classList = "svg-icon"
            accountNameEditing = false


        } else {
            accountDisplayName.classList = "hidden"
            accountDisplayNameEdit.classList.toggle("error", false)
            accountDisplayNameEdit.classList.toggle("hidden", false)
            accountDisplayNameEdit.value = accountDisplayName.innerText
            editIconOk.classList = "svg-icon"
            editIcon.classList = "svg-icon hidden"
            accountNameEditing = true
        }
    })

    if (logOut) {
        logOut.addEventListener("click", async () => {
            await edgeFunction("log-out", "POST")
            await cookieStore.delete("login_token")
            goToPathWithPrev("/login")
        })
    }
})

document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;

    e.preventDefault()
    goToPathWithPrev(link.href)
});