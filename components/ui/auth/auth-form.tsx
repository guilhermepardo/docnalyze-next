export default function AuthForm(
    { form, formOptions, title, handleChange, handleSubmit }:
    { form: React.ReactNode, formOptions: React.ReactNode | undefined, title: string, handleChange: Function, handleSubmit: Function }
) {

    return (
        <>
            <h1> { title } </h1>

            <form onSubmit={handleSubmit()} onChange={handleChange()}>

                { form }

            </form>

            {formOptions}

        </>
    )

}