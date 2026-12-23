# Forms and Text Fields (6.4.0+)

Applies to: **iOS, Android, React Native, Flutter and Cordova 6.4.0+**.

A **form** collects answers in a Purchasely Screen. You build it in the Screen Composer: text fields, switches, radio buttons, and a button with the action **Submit form**. When the user submits a valid form, the SDK gives all the answers to your app in one call. The app needs no code to show the form, only a listener to receive the values.

On an SDK older than 6.4.0, the Screen does not show the text fields, and the submit button goes directly to its next action. Put Screens with a form behind an audience on the SDK or app version when old versions of the app are still in use.

Official docs: <https://docs.purchasely.com/docs/forms>, <https://docs.purchasely.com/docs/receiving-form-values>

## Receive the values

Set the listener once, when the app starts. The SDK calls it on the main thread, each time the user submits a valid form.

### iOS (Swift)

```swift
final class FormHandler: NSObject, PLYFormDelegate {
    func onFormSubmitted(formId: String, values: [String: Any], presentation: PLYPresentation?) {
        guard formId == "onboarding_profile" else { return }
        let firstName = values["first_name"] as? String
        let newsletter = values["newsletter"] as? Bool ?? false
        // Save the profile in your backend
    }
}

Purchasely.setFormDelegate(FormHandler())
// Later, to stop receiving the values:
Purchasely.setFormDelegate(nil)
```

The SDK keeps a **strong** reference to the delegate until you call `setFormDelegate(nil)`. Do not pass a view controller: it would stay in memory.

### Android (Kotlin)

```kotlin
import io.purchasely.ext.FormListener

Purchasely.formListener = object : FormListener {
    override fun onFormSubmitted(formId: String, values: Map<String, Any>, presentation: PLYPresentation?) {
        if (formId != "onboarding_profile") return
        val firstName = values["first_name"] as? String
        val newsletter = values["newsletter"] as? Boolean ?: false
        // Save the profile in your backend
    }
}
// Later, to stop receiving the values:
Purchasely.formListener = null
```

Java: `Purchasely.setFormListener(new FormListener() { … })`, with `values` typed `Map<String, ?>`. An exception in the listener stops the next actions of the button.

### React Native

```typescript
const subscription = Purchasely.addFormListener(({ formId, values, presentation }) => {
  if (formId !== 'onboarding_profile') return;
  const firstName = values.first_name as string | undefined;
  const newsletter = (values.newsletter as boolean | undefined) ?? false;
  // Save the profile in your backend
});

// Later, to stop receiving the values:
subscription.remove();            // this listener
Purchasely.removeFormListener();  // all the listeners
```

### Flutter

```dart
class MyFormListener implements FormListener {
  @override
  void onFormSubmitted(String formId, Map<String, dynamic> values, PLYPresentation? presentation) {
    if (formId != 'onboarding_profile') return;
    final firstName = values['first_name'] as String?;
    final newsletter = values['newsletter'] as bool? ?? false;
    // Save the profile in your backend
  }
}

Purchasely.setFormListener(MyFormListener());
// Later, to stop receiving the values:
Purchasely.clearFormListener();
```

### Cordova

```javascript
Purchasely.addFormListener(
  function(form) {
    if (form.formId !== 'onboarding_profile') return;
    var firstName = form.values.first_name;             // undefined when the field is empty
    var newsletter = form.values.newsletter === true;
    // Save the profile in your backend
  },
  function(error) { console.error('Form listener error:', error); }
);

// Later, to stop receiving the values:
Purchasely.removeFormListener();
```

On iOS, Android, Flutter and Cordova there is **one** listener: a second call replaces the first. React Native accepts several.

## The values

`values` has one entry for each field with a value. The key is the **Field name** of the Console.

| Field | Type of the value |
|-------|-------------------|
| Text field | String, without the spaces at the start and at the end |
| Switch | Boolean. String when the switch has custom values in the Console |
| Radio buttons | String. The values `true` and `false` arrive as Booleans |
| Quiz with one answer | String |
| Quiz with several answers | List of strings, in the order of the selection. It is a list also with one answer |

**A field gives no key** when it is empty, when the user selected nothing, or when a conditional visibility hides it. Always read a value as optional.

- `formId` is the id that you set in the Console. Several Screens can use the same id (each Screen starts with `form_1`): use `presentation?.screenId` to know the Screen.
- **A quiz is also a form.** When the user validates a quiz, the listener gets a call with the form id `{quiz id}_form`. Filter on `formId`.

## What the listener must not do

- **Do not close the Screen in the listener.** Set the next action of the submit button in the Console (**Close**, **Open Screen**…). The SDK runs it after the listener.
- **Do not expect the SDK to wait.** The next action does not wait for your network call.
- **Do not log the values.** They can hold personal data (an email address, a phone number). Log the field names only.

## User attributes and consent

A field can also save its answer in a custom user attribute. This is a Console setting and needs no code. The attribute can then target an audience, or show in a Screen with `{{ user.first_name }}`. A text field opens with the saved value.

- By default the SDK saves the attribute when the user submits a valid form. The Console can save it as soon as the user leaves the field.
- **From 6.4.0, when the user refuses the `personalization` purpose, the SDK does not save the answers of a Screen as user attributes.** This covers forms, text fields, choices, surveys and quizzes. The form listener still gets the values.
- When a field saves no attribute, the SDK keeps no copy of its value and does not send it to Purchasely.

## Events

A field of a form sends no `OPTIONS_SELECTED` and no `OPTIONS_VALIDATED` event. A quiz keeps its two events. Do not build analytics of a form on these events: send your own from the listener, without personal data.

## Limits

- On tvOS and Android TV, a text field is read only. It never blocks the form.
- There is no password field. For a login or a sign-up, use [BYOS](byos.md).
- When the user closes the Screen before the submit button, the app receives nothing.

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| The listener is never called | No button has the action **Submit form**, or the field has no **Form id** | Fix the Screen in the Console. The Composer shows a warning |
| The submit button stays disabled | A required field is empty, or a text has a wrong format. A required switch must be on | Expected. Set an error message on the field |
| A key is missing in `values` | The field is empty, hidden, or nothing is selected | Expected. Read the value as optional |
| The listener gets an unknown `formId` that ends with `_form` | The user validated a quiz | Filter on `formId` |
| The text field does not show | The app runs an SDK older than 6.4.0 | Update the SDK |

## See also

- [byos.md](byos.md): a native screen of your app in a Flow
- [user-attributes-targeting.md](user-attributes-targeting.md): custom user attributes and audiences
- [privacy-settings.md](privacy-settings.md): the `personalization` purpose
